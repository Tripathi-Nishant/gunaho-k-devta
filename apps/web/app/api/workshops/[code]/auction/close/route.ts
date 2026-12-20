import { NextResponse } from "next/server";
import {
  randomHex,
  resolveAuctionWinner,
  sealEnvelope,
  transitionWorkshop,
} from "@santa/core";
import { getWorkshopByCode, recordEvent, toPublicWorkshop } from "@/lib/store";

export async function POST(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop || !workshop.auction || workshop.status !== "AUCTION_OPEN") {
    return NextResponse.json({ error: "AUCTION_NOT_OPEN" }, { status: 409 });
  }

  const revealed = Object.values(workshop.auction.bids)
    .filter((b) => b.bidReveal !== null && b.nonce !== null)
    .map((b) => ({
      elfId: b.elfId,
      bidCommit: b.bidCommit,
      amount: b.bidReveal!,
      nonce: b.nonce!,
    }));

  let winner;
  try {
    winner = resolveAuctionWinner(revealed, workshop.salt);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "NO_VALID_BIDS" },
      { status: 400 }
    );
  }

  const winnerElf = workshop.elves.find((e) => e.id === winner.elfId);
  if (winnerElf) {
    winnerElf.heroPoints = Math.max(0, winnerElf.heroPoints - winner.amount);
    winnerElf.xp += 150;
  }

  if (workshop.pendingDropoutElfId) {
    const dropped = workshop.elves.find(
      (e) => e.id === workshop.pendingDropoutElfId
    );
    if (dropped) dropped.status = "DROPPED";
  }

  // Seal a rescue envelope for the orphan to the winning Elf's X25519 public key
  const season = workshop.seasons.find((s) => s.number === workshop.currentEpoch);
  const orphan =
    workshop.elves.find((e) => e.id === workshop.auction?.orphanElfId) ??
    workshop.elves.find((e) => e.status === "ACTIVE" && e.id !== winner.elfId);

  if (season && winnerElf && orphan) {
    season.envelopes[winnerElf.id] = sealEnvelope(
      {
        recipientId: orphan.id,
        recipientName: orphan.displayName,
        epoch: workshop.currentEpoch,
        nonce: randomHex(16),
      },
      winnerElf.boxPk
    );
  }

  workshop.auction.status = "REASSIGNED";
  workshop.auction.winnerElfId = winner.elfId;
  workshop.pendingDropoutElfId = null;
  workshop.dropoutCancelUntil = null;

  workshop.status = transitionWorkshop(workshop.status, "AUCTION_CLOSED");
  workshop.status = transitionWorkshop(workshop.status, "REASSIGNED");
  workshop.status = transitionWorkshop(workshop.status, "SEALED");

  recordEvent(workshop, "RESCUE_AUCTION_SETTLED", {
    season: workshop.currentEpoch,
    winnerElfId: winner.elfId,
    winningBid: winner.amount,
    note: `A transfer occurred. Season ${workshop.currentEpoch} patched. New commitment valid.`,
  });

  return NextResponse.json({
    winner,
    workshop: toPublicWorkshop(workshop),
  });
}
