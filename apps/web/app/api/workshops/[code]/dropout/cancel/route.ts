import { NextResponse } from "next/server";
import { transitionWorkshop } from "@santa/core";
import { getWorkshopByCode, recordEvent, toPublicWorkshop } from "@/lib/store";

export async function POST(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  try {
    workshop.status = transitionWorkshop(workshop.status, "SEALED");
    const cancelledElfId = workshop.pendingDropoutElfId;
    workshop.pendingDropoutElfId = null;
    workshop.dropoutCancelUntil = null;

    recordEvent(workshop, "CHIMNEY_COLLAPSE_CANCELLED", {
      elfId: cancelledElfId,
    });

    return NextResponse.json(toPublicWorkshop(workshop));
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "ILLEGAL_TRANSITION" },
      { status: 409 }
    );
  }
}
