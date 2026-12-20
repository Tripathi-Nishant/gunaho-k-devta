import { NextResponse } from "next/server";
import { createWorkshop, toPublicWorkshop } from "@/lib/store";
import { createWorkshopSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`create:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = createWorkshopSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const workshop = await createWorkshop(parsed.data);
  return NextResponse.json(toPublicWorkshop(workshop), { status: 201 });
}
