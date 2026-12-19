import { hashString } from "./commit";

export interface SealedBid {
  elfId: string;
  bidCommit: string;
}

export interface RevealedBid {
  elfId: string;
  bidCommit: string;
  amount: number;
  nonce: string;
}

export interface AuctionWinner {
  elfId: string;
  amount: number;
  tieBreakHash: string;
}

export function commitBid(amount: number, nonce: string): string {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error("INVALID_BID: Hero Points bid must be a non-negative integer");
  }
  return hashString(`bid:${amount}||${nonce}`);
}

export function verifyBidReveal(bid: RevealedBid): boolean {
  if (!Number.isInteger(bid.amount) || bid.amount < 0) return false;
  return commitBid(bid.amount, bid.nonce) === bid.bidCommit;
}

/**
 * Resolves the winning bid among valid revealed bids.
 * Highest Hero Points bid wins; ties break deterministically via seeded hash.
 */
export function resolveAuctionWinner(
  revealedBids: RevealedBid[],
  tieBreakSeedHex: string
): AuctionWinner {
  const valid = revealedBids.filter(verifyBidReveal);
  if (valid.length === 0) {
    throw new Error("NO_VALID_BIDS: Cannot close Rescue Auction without valid bids");
  }

  const scored = valid.map((bid) => ({
    elfId: bid.elfId,
    amount: bid.amount,
    tieBreakHash: hashString(`tiebreak:${tieBreakSeedHex}:${bid.elfId}`),
  }));

  scored.sort((a, b) => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    return a.tieBreakHash.localeCompare(b.tieBreakHash);
  });

  return scored[0]!;
}
