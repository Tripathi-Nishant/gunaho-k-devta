import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyElfAuth } from "@/lib/auth";
import { getWorkshopByCode, recordEvent, saveWorkshop } from "@/lib/store";

const guessSchema = z.object({
  elfId: z.string().min(1),
  guessedSantaId: z.string().min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }
  if (workshop.status === "REVEAL_DAY" || workshop.status === "ARCHIVED") {
    return NextResponse.json(
      { error: "GUESSES_LOCKED_AFTER_REVEAL" },
      { status: 409 }
    );
  }

  const rawBody = await request.text();
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = guessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const auth = verifyElfAuth(request, workshop, rawBody, {
    allowElfIds: [parsed.data.elfId],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (parsed.data.elfId === parsed.data.guessedSantaId) {
    return NextResponse.json(
      { error: "CANNOT_GUESS_YOURSELF" },
      { status: 400 }
    );
  }

  workshop.guesses[parsed.data.elfId] = parsed.data.guessedSantaId;
  recordEvent(workshop, "SANTA_GUESS_LOCKED", {
    elfId: parsed.data.elfId,
  });
  await saveWorkshop(workshop);

  return NextResponse.json({
    ok: true,
    guessedSantaId: parsed.data.guessedSantaId,
  });
}
