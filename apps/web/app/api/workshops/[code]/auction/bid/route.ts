import { NextResponse } from "next/server";
import { transitionWorkshop } from "@santa/core";
import { verifyElfAuth } from "@/lib/auth";
import {
  getWorkshopByCode,
  recordEvent,
  saveWorkshop,
  toPublicWorkshop,
} from "@/lib/store";
import { auctionBidSchema } from "@/lib/validation";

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

  const parsed = auctionBidSchema.safeParse(body);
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

  const bidder = workshop.elves.find(
    (e) => e.id === parsed.data.elfId && e.status === "ACTIVE"
  );
  if (!bidder) {
    return NextResponse.json({ error: "ELF_NOT_ACTIVE" }, { status: 404 });
  }

  if (workshop.status === "DROPOUT_PENDING") {
    workshop.status = transitionWorkshop(workshop.status, "AUCTION_OPEN");
    const dropoutId = workshop.pendingDropoutElfId ?? bidder.id;
    workshop.auction = {
      id: crypto.randomUUID(),
      seasonNumber: workshop.currentEpoch,
      orphanElfId: dropoutId,
      freedSantaId: null,
      status: "OPEN",
      winnerElfId: null,
      bids: {},
      createdAt: new Date().toISOString(),
    };
    recordEvent(workshop, "RESCUE_AUCTION_OPENED", {
      season: workshop.currentEpoch,
      tradeOff:
        "Quick Patch mode: faster, but the freed Santa learns their old recipient left.",
    });
  } else if (workshop.status !== "AUCTION_OPEN" || !workshop.auction) {
    return NextResponse.json({ error: "AUCTION_NOT_OPEN" }, { status: 409 });
  }

  workshop.auction.bids[bidder.id] = {
    elfId: bidder.id,
    bidCommit: parsed.data.bidCommit,
    bidReveal: null,
    nonce: null,
  };

  recordEvent(workshop, "AUCTION_BID_COMMITTED", {
    elfId: bidder.id,
    bidCommit: parsed.data.bidCommit,
  });
  await saveWorkshop(workshop);

  return NextResponse.json(toPublicWorkshop(workshop), { status: 201 });
}
