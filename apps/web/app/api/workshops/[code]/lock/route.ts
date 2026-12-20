import { NextResponse } from "next/server";
import {
  commitConstraints,
  commitParticipants,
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

  const activeElves = workshop.elves.filter((e) => e.status === "ACTIVE");
  if (activeElves.length < 2) {
    return NextResponse.json(
      { error: "NOT_ENOUGH_ELVES", min: 2, current: activeElves.length },
      { status: 400 }
    );
  }

  try {
    workshop.status = transitionWorkshop(workshop.status, "DOORS_LOCKED");
    workshop.participantsCommitment = commitParticipants(
      activeElves.map((e) => `${e.boxPk}:${e.signPk}`)
    );
    workshop.constraintsCommitment = commitConstraints(workshop.forbiddenEdges);
    workshop.status = transitionWorkshop(workshop.status, "SEEDING");

    recordEvent(workshop, "DOORS_LOCKED", {
      participantCount: activeElves.length,
      participantsCommitment: workshop.participantsCommitment,
      constraintsCommitment: workshop.constraintsCommitment,
    });
    await saveWorkshop(workshop);

    return NextResponse.json(toPublicWorkshop(workshop));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ILLEGAL_TRANSITION" },
      { status: 409 }
    );
  }
}
