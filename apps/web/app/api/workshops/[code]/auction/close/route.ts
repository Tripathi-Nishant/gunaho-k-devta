import { NextResponse } from "next/server";
import {
  randomHex,
  resolveAuctionWinner,
  sealEnvelope,
  shuffleAssignments,
  transitionWorkshop,
} from "@santa/core";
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
  if (!workshop || !workshop.auction || workshop.status !== "AUCTION_OPEN") {
    return NextResponse.json({ error: "AUCTION_NOT_OPEN" }, { status: 409 });
  }

  const rawBody = await request.text();
  const auth = verifyElfAuth(request, workshop, rawBody, {
    requireHeadElf: true,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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
  if (!winnerElf) {
    return NextResponse.json({ error: "WINNER_NOT_FOUND" }, { status: 404 });
  }

  winnerElf.heroPoints = Math.max(0, winnerElf.heroPoints - winner.amount);
  winnerElf.xp += 150;

  const dropoutId = workshop.pendingDropoutElfId;
  const season = workshop.seasons.find(
    (s) => s.number === workshop.currentEpoch
  );

  if (dropoutId && season && season.seedHex) {
    // Deterministically recover the orphan from seedHex in memory only,
    // seal a fresh envelope to the winner, and invalidate the dropout's slot.
    const activeBeforeDrop = workshop.elves.filter((e) => e.status === "ACTIVE");
    const { mapping } = shuffleAssignments(
      activeBeforeDrop.map((e) => e.id),
      workshop.forbiddenEdges,
      season.seedHex
    );
    const orphanId = mapping[dropoutId];
    const orphanElf = activeBeforeDrop.find((e) => e.id === orphanId);

    if (orphanElf) {
      season.envelopes[winnerElf.id] = sealEnvelope(
        {
          recipientId: orphanElf.id,
          recipientName: orphanElf.displayName,
          epoch: workshop.currentEpoch,
          nonce: randomHex(16),
        },
        winnerElf.boxPk
      );
    }

    delete season.envelopes[dropoutId];
    season.confirmations = season.confirmations.filter(
      (c) => c.giverId !== dropoutId && c.giverId !== winnerElf.id
    );

    const dropped = workshop.elves.find((e) => e.id === dropoutId);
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
  workshop.status = transitionWorkshop(workshop.status, "CONFIRMING");

  recordEvent(workshop, "RESCUE_AUCTION_SETTLED", {
    season: workshop.currentEpoch,
    winnerElfId: winner.elfId,
    winningBid: winner.amount,
    note: `A transfer occurred. Season ${workshop.currentEpoch} patched. Winner must confirm new envelope.`,
  });
  await saveWorkshop(workshop);

  return NextResponse.json({
    winner,
    workshop: toPublicWorkshop(workshop),
  });
}
