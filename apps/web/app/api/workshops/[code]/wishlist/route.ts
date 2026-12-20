import { NextResponse } from "next/server";
import { verifyElfAuth } from "@/lib/auth";
import { getWorkshopByCode, recordEvent, saveWorkshop } from "@/lib/store";
import { wishlistSchema } from "@/lib/validation";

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
  const elfId = url.searchParams.get("elfId") ?? auth.elfId;
  const wl = workshop.wishlists[elfId];

  return NextResponse.json({
    elfId,
    items: wl?.items ?? [],
    shipping: wl?.shipping ?? {},
  });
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

  const parsed = wishlistSchema.safeParse(body);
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

  const elf = workshop.elves.find((e) => e.id === parsed.data.elfId);
  if (!elf) {
    return NextResponse.json({ error: "ELF_NOT_FOUND" }, { status: 404 });
  }

  const prevCount = workshop.wishlists[elf.id]?.items.length ?? 0;
  workshop.wishlists[elf.id] = {
    items: parsed.data.items,
    shipping: parsed.data.shipping ?? {},
    updatedAt: new Date().toISOString(),
  };

  if (prevCount < 3 && parsed.data.items.length >= 3) {
    elf.xp += 30;
  }

  recordEvent(workshop, "WISHLIST_UPDATED", {
    elfId: elf.id,
    itemCount: parsed.data.items.length,
  });
  await saveWorkshop(workshop);

  return NextResponse.json({
    ok: true,
    items: workshop.wishlists[elf.id]!.items,
    shipping: workshop.wishlists[elf.id]!.shipping,
    xp: elf.xp,
  });
}
