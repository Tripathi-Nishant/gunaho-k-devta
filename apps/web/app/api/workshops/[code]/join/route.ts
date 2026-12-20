import { NextResponse } from "next/server";
import {
  getWorkshopByCode,
  recordEvent,
  saveWorkshop,
  toPublicWorkshop,
} from "@/lib/store";
import { joinWorkshopSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`join:${ip}`, 40, 60_000).allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }
  if (workshop.status !== "LOBBY") {
    return NextResponse.json({ error: "DOORS_ALREADY_LOCKED" }, { status: 409 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = joinWorkshopSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const elfId = crypto.randomUUID();
  const now = new Date().toISOString();

  workshop.elves.push({
    id: elfId,
    displayName: parsed.data.displayName,
    avatar: parsed.data.avatar,
    boxPk: parsed.data.boxPk,
    signPk: parsed.data.signPk,
    entropyCommit: parsed.data.entropyCommit,
    entropyReveal: null,
    status: "ACTIVE",
    xp: 45, // 20 forge key + 15 snow globe + 10 early join
    heroPoints: 100,
    rank: "Apprentice Elf",
    joinedAt: now,
  });

  if (!workshop.headElfId) {
    workshop.headElfId = elfId;
  }

  for (const targetId of parsed.data.forbiddenTargetIds) {
    if (targetId !== elfId) {
      workshop.forbiddenEdges.push({ from: elfId, to: targetId });
    }
  }

  recordEvent(workshop, "ELF_JOINED", {
    elfId,
    displayName: parsed.data.displayName,
    entropyCommit: parsed.data.entropyCommit,
  });
  await saveWorkshop(workshop);

  return NextResponse.json(
    { elfId, workshop: toPublicWorkshop(workshop) },
    { status: 201 }
  );
}
