import { NextResponse } from "next/server";
import { verifyBidReveal } from "@santa/core";
import { verifyElfAuth } from "@/lib/auth";
import {
  getWorkshopByCode,
  recordEvent,
  saveWorkshop,
  toPublicWorkshop,
} from "@/lib/store";
import { auctionRevealSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop || !workshop.auction || workshop.status !== "AUCTION_OPEN") {
    return NextResponse.json({ error: "AUCTION_NOT_OPEN" }, { status: 409 });
  }

  const rawBody = await request.text();
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = auctionRevealSchema.safeParse(body);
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

  const bid = workshop.auction.bids[parsed.data.elfId];
  if (!bid) {
    return NextResponse.json({ error: "BID_NOT_FOUND" }, { status: 404 });
  }

  const valid = verifyBidReveal({
    elfId: bid.elfId,
    bidCommit: bid.bidCommit,
    amount: parsed.data.amount,
    nonce: parsed.data.nonce,
  });
  if (!valid) {
    return NextResponse.json({ error: "BID_COMMIT_MISMATCH" }, { status: 400 });
  }

  const elf = workshop.elves.find((e) => e.id === bid.elfId);
  if (!elf || parsed.data.amount > elf.heroPoints) {
    return NextResponse.json(
      { error: "INSUFFICIENT_HERO_POINTS" },
      { status: 400 }
    );
  }

  bid.bidReveal = parsed.data.amount;
  bid.nonce = parsed.data.nonce;

  recordEvent(workshop, "AUCTION_BID_REVEALED", {
    elfId: bid.elfId,
    amount: parsed.data.amount,
  });
  await saveWorkshop(workshop);

  return NextResponse.json(toPublicWorkshop(workshop));
}
