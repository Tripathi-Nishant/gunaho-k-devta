import { NextResponse } from "next/server";
import { transitionWorkshop } from "@santa/core";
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

  try {
    workshop.status = transitionWorkshop(workshop.status, "REVEAL_DAY");
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ILLEGAL_TRANSITION" },
      { status: 409 }
    );
  }

  workshop.revealAt = new Date().toISOString();
  const season = workshop.seasons.find((s) => s.number === workshop.currentEpoch);
  if (season) {
    season.status = "REVEALED";
  }

  recordEvent(workshop, "REVEAL_DAY_OPENED", {
    season: workshop.currentEpoch,
    revealedAt: workshop.revealAt,
  });
  await saveWorkshop(workshop);

  return NextResponse.json(toPublicWorkshop(workshop));
}
