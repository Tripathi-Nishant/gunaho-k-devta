import { NextResponse } from "next/server";
import {
  commitParticipants,
  commitSalt,
  randomHex,
  startFreshSeason,
  transitionWorkshop,
} from "@santa/core";
import { getWorkshopByCode, recordEvent, toPublicWorkshop } from "@/lib/store";

export async function POST(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  try {
    workshop.status = transitionWorkshop(workshop.status, "FRESH_SEASON");
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ILLEGAL_TRANSITION" },
      { status: 409 }
    );
  }

  // Mark dropped elf and move old season to deadSeasons (unreachable from live endpoints)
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

  // Fresh server salt & reset entropy reveals for remaining active Elves
  workshop.salt = randomHex(32);
  workshop.saltCommitment = commitSalt(workshop.salt);
  const activeElves = workshop.elves.filter((e) => e.status === "ACTIVE");
  for (const elf of activeElves) {
    elf.entropyReveal = null;
  }
  workshop.participantsCommitment = commitParticipants(
    activeElves.map((e) => `${e.boxPk}:${e.signPk}`)
  );

  workshop.status = transitionWorkshop(workshop.status, "SEEDING");

  recordEvent(workshop, "EPOCH_DEAD", { deadEpoch });
  recordEvent(workshop, "FRESH_SEASON_STARTED", {
    newEpoch: next.epoch,
    saltCommitment: workshop.saltCommitment,
    revealUnlockAt: next.revealUnlockAt,
    note: "Simulated time-lock. Production uses a Pietrzak VDF.",
  });

  return NextResponse.json({
    deadEpoch,
    newEpoch: next.epoch,
    revealUnlockAt: next.revealUnlockAt,
    workshop: toPublicWorkshop(workshop),
  });
}
