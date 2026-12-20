import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyElfAuth } from "@/lib/auth";
import { getWorkshopByCode, recordEvent, saveWorkshop } from "@/lib/store";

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
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  const auth = verifyElfAuth(request, workshop, "");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(request.url);
  const mailboxId = url.searchParams.get("mailboxId");
  const toElfId = url.searchParams.get("toElfId") ?? auth.elfId;

  const messages = workshop.hotlineMessages.filter((m) => {
    if (m.seasonNumber !== workshop.currentEpoch) return false;
    if (mailboxId && m.mailboxId === mailboxId) return true;
    return m.toElfId === toElfId;
  });

  return NextResponse.json({ messages });
}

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
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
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

  const auth = verifyElfAuth(request, workshop, rawBody, {
    allowElfIds: [parsed.data.fromElfId],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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
  await saveWorkshop(workshop);

  return NextResponse.json({ ok: true, message: msg }, { status: 201 });
}
