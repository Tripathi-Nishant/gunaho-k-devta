import { NextResponse } from "next/server";
import { z } from "zod";
import { getWorkshopByCode, recordEvent } from "@/lib/store";

const hotlinePostSchema = z.object({
  fromElfId: z.string().min(1),
  toElfId: z.string().min(1),
  ciphertext: z.string().min(8).max(8192),
  mailboxId: z.string().min(4).max(128),
  replyPk: z.string().min(32).max(128),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  const url = new URL(request.url);
  const mailboxId = url.searchParams.get("mailboxId");
  const toElfId = url.searchParams.get("toElfId");

  const messages = workshop.hotlineMessages.filter((m) => {
    if (m.seasonNumber !== workshop.currentEpoch) return false;
    if (mailboxId && m.mailboxId === mailboxId) return true;
    if (toElfId && m.toElfId === toElfId) return true;
    return !mailboxId && !toElfId;
  });

  return NextResponse.json({ messages });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = hotlinePostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const sender = workshop.elves.find((e) => e.id === parsed.data.fromElfId);
  if (sender) sender.xp += 10;

  const msg = {
    id: crypto.randomUUID(),
    seasonNumber: workshop.currentEpoch,
    toElfId: parsed.data.toElfId,
    ciphertext: parsed.data.ciphertext,
    mailboxId: parsed.data.mailboxId,
    replyPk: parsed.data.replyPk,
    createdAt: new Date().toISOString(),
  };

  workshop.hotlineMessages.push(msg);
  recordEvent(workshop, "HOTLINE_MESSAGE_SENT", {
    season: workshop.currentEpoch,
    mailboxId: msg.mailboxId,
  });

  return NextResponse.json({ ok: true, message: msg }, { status: 201 });
}
