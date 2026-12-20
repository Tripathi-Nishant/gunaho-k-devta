import { NextResponse } from "next/server";
import { CANCEL_WINDOW_MS, transitionWorkshop } from "@santa/core";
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
  let body: { elfId?: string };
  try {
    body = JSON.parse(rawBody) as { elfId?: string };
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const elf = workshop.elves.find(
    (e) => e.id === body.elfId && e.status === "ACTIVE"
  );
  if (!elf) {
    return NextResponse.json({ error: "ELF_NOT_ACTIVE" }, { status: 404 });
  }

  const allowElfIds = [elf.id];
  if (workshop.headElfId) allowElfIds.push(workshop.headElfId);
  const auth = verifyElfAuth(request, workshop, rawBody, { allowElfIds });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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
    await saveWorkshop(workshop);

    return NextResponse.json(toPublicWorkshop(workshop));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ILLEGAL_TRANSITION" },
      { status: 409 }
    );
  }
}
