import { NextResponse } from "next/server";
import { verifyEntropyCommit } from "@santa/core";
import { getWorkshopByCode, recordEvent, saveWorkshop } from "@/lib/store";
import { entropyRevealSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }
  if (workshop.status !== "SEEDING") {
    return NextResponse.json({ error: "NOT_SEEDING" }, { status: 409 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = entropyRevealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const elf = workshop.elves.find((e) => e.id === parsed.data.elfId);
  if (!elf) {
    return NextResponse.json({ error: "ELF_NOT_FOUND" }, { status: 404 });
  }

  if (!verifyEntropyCommit(parsed.data.entropyHex, elf.entropyCommit)) {
    return NextResponse.json(
      { error: "ENTROPY_COMMIT_MISMATCH" },
      { status: 400 }
    );
  }

  elf.entropyReveal = parsed.data.entropyHex;
  recordEvent(workshop, "ENTROPY_REVEALED", { elfId: elf.id });
  await saveWorkshop(workshop);

  return NextResponse.json({ ok: true, elfId: elf.id });
}
