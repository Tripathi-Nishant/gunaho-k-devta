import { NextResponse } from "next/server";
import { getWorkshopByCode, toPublicWorkshop } from "@/lib/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json(toPublicWorkshop(workshop));
}
