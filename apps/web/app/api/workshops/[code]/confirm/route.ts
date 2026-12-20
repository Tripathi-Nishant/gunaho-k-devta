import { NextResponse } from "next/server";
import { verifyConfirmationSignature, transitionWorkshop } from "@santa/core";
import { getWorkshopByCode, recordEvent, saveWorkshop } from "@/lib/store";
import { confirmSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  const season = workshop.seasons.find((s) => s.number === workshop.currentEpoch);
  if (!season) {
    return NextResponse.json({ error: "NO_ACTIVE_SEASON" }, { status: 409 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const elf = workshop.elves.find((e) => e.id === parsed.data.giverId);
  if (!elf) {
    return NextResponse.json({ error: "ELF_NOT_FOUND" }, { status: 404 });
  }

  if (!verifyConfirmationSignature(parsed.data, elf.signPk)) {
    return NextResponse.json({ error: "INVALID_SIGNATURE" }, { status: 400 });
  }

  const alreadyConfirmed = season.confirmations.some(
    (c) => c.giverId === parsed.data.giverId
  );
  if (alreadyConfirmed) {
    return NextResponse.json({ error: "ALREADY_CONFIRMED" }, { status: 409 });
  }

  season.confirmations.push(parsed.data);
  elf.xp += 50;

  recordEvent(workshop, "ELF_CONFIRMED", {
    epoch: parsed.data.epoch,
    giverId: parsed.data.giverId,
    tag: parsed.data.tag,
  });

  const activeCount = workshop.elves.filter((e) => e.status === "ACTIVE").length;
  if (
    workshop.status === "CONFIRMING" &&
    season.confirmations.length === activeCount
  ) {
    workshop.status = transitionWorkshop(workshop.status, "SEALED");
    season.status = "SEALED";
    recordEvent(workshop, "SEASON_SEALED", {
      season: season.number,
      confirmedCount: activeCount,
    });
  }
  await saveWorkshop(workshop);

  return NextResponse.json({
    ok: true,
    confirmedCount: season.confirmations.length,
    expectedCount: activeCount,
    status: workshop.status,
  });
}
