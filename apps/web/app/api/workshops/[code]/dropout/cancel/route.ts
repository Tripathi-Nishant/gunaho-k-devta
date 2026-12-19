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
  const allowElfIds: string[] = [];
  if (workshop.pendingDropoutElfId) allowElfIds.push(workshop.pendingDropoutElfId);
  if (workshop.headElfId) allowElfIds.push(workshop.headElfId);

  const auth = verifyElfAuth(request, workshop, rawBody, { allowElfIds });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    workshop.status = transitionWorkshop(workshop.status, "SEALED");
    const cancelledElfId = workshop.pendingDropoutElfId;
    workshop.pendingDropoutElfId = null;
    workshop.dropoutCancelUntil = null;

    recordEvent(workshop, "CHIMNEY_COLLAPSE_CANCELLED", {
      elfId: cancelledElfId,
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
