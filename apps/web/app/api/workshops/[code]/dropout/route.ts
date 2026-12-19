import { NextResponse } from "next/server";
import { CANCEL_WINDOW_MS, transitionWorkshop } from "@santa/core";
import { getWorkshopByCode, recordEvent, toPublicWorkshop } from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  let body: { elfId?: string };
  try {
    body = (await request.json()) as { elfId?: string };
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const elf = workshop.elves.find(
    (e) => e.id === body.elfId && e.status === "ACTIVE"
  );
  if (!elf) {
    return NextResponse.json({ error: "ELF_NOT_ACTIVE" }, { status: 404 });
  }

  try {
    workshop.status = transitionWorkshop(workshop.status, "DROPOUT_PENDING");
    workshop.pendingDropoutElfId = elf.id;
    workshop.dropoutCancelUntil = new Date(
      Date.now() + CANCEL_WINDOW_MS
    ).toISOString();

    recordEvent(workshop, "CHIMNEY_COLLAPSE_REQUESTED", {
      elfId: elf.id,
      cancelUntil: workshop.dropoutCancelUntil,
    });

    return NextResponse.json(toPublicWorkshop(workshop));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ILLEGAL_TRANSITION" },
      { status: 409 }
    );
  }
}
