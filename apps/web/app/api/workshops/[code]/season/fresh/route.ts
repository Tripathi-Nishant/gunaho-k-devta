import { NextResponse } from "next/server";
import {
  checkFeasibility,
  commitParticipants,
  commitSalt,
  randomHex,
  startFreshSeason,
  transitionWorkshop,
} from "@santa/core";
import { verifyElfAuth } from "@/lib/auth";
import {
  getWorkshopByCode,
  recordEvent,
  saveWorkshop,
  toPublicWorkshop,
} from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  const rawBody = await request.text();
  const auth = verifyElfAuth(request, workshop, rawBody, {
    requireHeadElf: true,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (
    workshop.dropoutCancelUntil &&
    Date.now() < new Date(workshop.dropoutCancelUntil).getTime()
  ) {
    return NextResponse.json(
      {
        error: "CANCEL_WINDOW_ACTIVE",
        cancelUntil: workshop.dropoutCancelUntil,
      },
      { status: 423 }
    );
  }

  const remainingElves = workshop.elves.filter(
    (e) => e.status === "ACTIVE" && e.id !== workshop.pendingDropoutElfId
  );
  if (remainingElves.length < 2) {
    return NextResponse.json(
      { error: "NOT_ENOUGH_ELVES_FOR_FRESH_SEASON" },
      { status: 400 }
    );
  }
  const feasibility = checkFeasibility(
    remainingElves.map((e) => e.id),
    workshop.forbiddenEdges
  );
  if (!feasibility.feasible) {
    return NextResponse.json(
      {
        error: "IMPOSSIBLE_DRAW_AFTER_DROPOUT",
        unmatchedElves: feasibility.unmatchedElves,
      },
      { status: 422 }
    );
  }

  try {
    workshop.status = transitionWorkshop(workshop.status, "FRESH_SEASON");
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ILLEGAL_TRANSITION" },
      { status: 409 }
    );
  }

  if (workshop.pendingDropoutElfId) {
    const dropped = workshop.elves.find(
      (e) => e.id === workshop.pendingDropoutElfId
    );
    if (dropped) dropped.status = "DROPPED";
  }

  const oldSeasonIdx = workshop.seasons.findIndex(
    (s) => s.number === workshop.currentEpoch
  );
  if (oldSeasonIdx !== -1) {
    const [oldSeason] = workshop.seasons.splice(oldSeasonIdx, 1);
    if (oldSeason) {
      oldSeason.status = "DEAD";
      workshop.deadSeasons.push(oldSeason);
    }
  }

  const { deadEpoch, next } = startFreshSeason(workshop.currentEpoch);
  workshop.currentEpoch = next.epoch;
  workshop.pendingDropoutElfId = null;
  workshop.dropoutCancelUntil = null;

  workshop.salt = randomHex(32);
  workshop.saltCommitment = commitSalt(workshop.salt);
  for (const elf of remainingElves) {
    elf.entropyReveal = null;
  }
  workshop.participantsCommitment = commitParticipants(
    remainingElves.map((e) => `${e.boxPk}:${e.signPk}`)
  );

  workshop.status = transitionWorkshop(workshop.status, "SEEDING");

  recordEvent(workshop, "EPOCH_DEAD", { deadEpoch });
  recordEvent(workshop, "FRESH_SEASON_STARTED", {
    newEpoch: next.epoch,
    saltCommitment: workshop.saltCommitment,
    revealUnlockAt: next.revealUnlockAt,
    note: "Simulated time-lock. Production uses a Pietrzak VDF.",
  });
  await saveWorkshop(workshop);

  return NextResponse.json({
    deadEpoch,
    newEpoch: next.epoch,
    revealUnlockAt: next.revealUnlockAt,
    workshop: toPublicWorkshop(workshop),
  });
}
