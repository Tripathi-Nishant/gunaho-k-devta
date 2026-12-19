import { NextResponse } from "next/server";
import { getWorkshopByCode, recordEvent } from "@/lib/store";
import { wishlistSchema } from "@/lib/validation";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  const url = new URL(request.url);
  const elfId = url.searchParams.get("elfId");
  if (elfId) {
    return NextResponse.json({
      elfId,
      items: workshop.wishlists[elfId] ?? [],
    });
  }

  return NextResponse.json({ wishlists: workshop.wishlists });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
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

  const elf = workshop.elves.find((e) => e.id === parsed.data.elfId);
  if (!elf) {
    return NextResponse.json({ error: "ELF_NOT_FOUND" }, { status: 404 });
  }

  const prevCount = (workshop.wishlists[elf.id] ?? []).length;
  workshop.wishlists[elf.id] = parsed.data.items;

  if (prevCount < 3 && parsed.data.items.length >= 3) {
    elf.xp += 30;
  }

  recordEvent(workshop, "WISHLIST_UPDATED", {
    elfId: elf.id,
    itemCount: parsed.data.items.length,
  });

  return NextResponse.json({
    ok: true,
    items: workshop.wishlists[elf.id],
    xp: elf.xp,
  });
}
