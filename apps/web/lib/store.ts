import {
  appendEvent,
  commitSalt,
  randomHex,
  type ChainedEvent,
  type ElfConfirmation,
  type ForbiddenEdge,
  type SealedEnvelope,
  type WorkshopStatus,
} from "@santa/core";
import { generateWorkshopCode } from "./rateLimit";

export interface StoredElf {
  id: string;
  displayName: string;
  avatar: string;
  boxPk: string;
  signPk: string;
  entropyCommit: string;
  entropyReveal: string | null;
  status: "ACTIVE" | "ABSENT" | "DROPPED";
  xp: number;
  heroPoints: number;
  rank: string;
  joinedAt: string;
}

export interface StoredSeason {
  id: string;
  number: number;
  status: "LIVE" | "DEAD" | "SEALED" | "REVEALED";
  seedHex: string | null;
  permutationCommitment: string | null;
  attempts: number | null;
  revealUnlockAt: string | null;
  envelopes: Record<string, SealedEnvelope>; // giverId -> sealed box (no plaintext!)
  confirmations: ElfConfirmation[];
  createdAt: string;
}

export interface StoredAuctionBid {
  elfId: string;
  bidCommit: string;
  bidReveal: number | null;
  nonce: string | null;
}

export interface StoredAuction {
  id: string;
  seasonNumber: number;
  orphanElfId: string;
  freedSantaId: string | null;
  status: "OPEN" | "CLOSED" | "REASSIGNED";
  winnerElfId: string | null;
  bids: Record<string, StoredAuctionBid>;
  createdAt: string;
}

export interface WishlistItem {
  title: string;
  url?: string;
  note?: string;
  price?: string;
}

export interface StoredHotlineMessage {
  id: string;
  seasonNumber: number;
  toElfId: string;
  ciphertext: string;
  mailboxId: string;
  replyPk: string;
  createdAt: string;
}

export interface StoredWorkshop {
  id: string;
  code: string;
  name: string;
  theme: string;
  giftBudget: string;
  giftDate: string;
  status: WorkshopStatus;
  currentEpoch: number;
  salt: string;
  saltCommitment: string;
  participantsCommitment: string | null;
  constraintsCommitment: string | null;
  revealAt: string | null;
  headElfId: string | null;
  pendingDropoutElfId: string | null;
  dropoutCancelUntil: string | null;
  elves: StoredElf[];
  forbiddenEdges: ForbiddenEdge[];
  seasons: StoredSeason[];
  deadSeasons: StoredSeason[]; // Isolated dead epochs — never served to clients
  auction: StoredAuction | null;
  wishlists: Record<string, WishlistItem[]>;
  hotlineMessages: StoredHotlineMessage[];
  events: ChainedEvent[];
  createdAt: string;
}

const workshopsByCode = new Map<string, StoredWorkshop>();

export function createWorkshop(input: {
  name: string;
  theme: string;
  giftBudget: string;
  giftDate: string;
}): StoredWorkshop {
  let code = generateWorkshopCode();
  while (workshopsByCode.has(code)) {
    code = generateWorkshopCode();
  }

  const salt = randomHex(32);
  const saltCommitment = commitSalt(salt);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  const genesisEvent = appendEvent(
    null,
    "WORKSHOP_CREATED",
    { code, name: input.name, saltCommitment },
    now
  );

  const workshop: StoredWorkshop = {
    id,
    code,
    name: input.name,
    theme: input.theme,
    giftBudget: input.giftBudget,
    giftDate: input.giftDate,
    status: "LOBBY",
    currentEpoch: 1,
    salt,
    saltCommitment,
    participantsCommitment: null,
    constraintsCommitment: null,
    revealAt: null,
    headElfId: null,
    pendingDropoutElfId: null,
    dropoutCancelUntil: null,
    elves: [],
    forbiddenEdges: [],
    seasons: [],
    deadSeasons: [],
    auction: null,
    wishlists: {},
    hotlineMessages: [],
    events: [genesisEvent],
    createdAt: now,
  };

  workshopsByCode.set(code, workshop);
  return workshop;
}

export function getWorkshopByCode(code: string): StoredWorkshop | undefined {
  return workshopsByCode.get(code.toUpperCase());
}

export function recordEvent(
  workshop: StoredWorkshop,
  type: string,
  payload: unknown
): ChainedEvent {
  const prev = workshop.events[workshop.events.length - 1] ?? null;
  const evt = appendEvent(prev, type, payload);
  workshop.events.push(evt);
  return evt;
}

export function toPublicWorkshop(w: StoredWorkshop) {
  const currentSeason = w.seasons.find((s) => s.number === w.currentEpoch) ?? null;
  return {
    id: w.id,
    code: w.code,
    name: w.name,
    theme: w.theme,
    giftBudget: w.giftBudget,
    giftDate: w.giftDate,
    status: w.status,
    currentEpoch: w.currentEpoch,
    saltCommitment: w.saltCommitment,
    participantsCommitment: w.participantsCommitment,
    constraintsCommitment: w.constraintsCommitment,
    revealAt: w.revealAt,
    headElfId: w.headElfId,
    pendingDropoutElfId: w.pendingDropoutElfId,
    dropoutCancelUntil: w.dropoutCancelUntil,
    auction: w.auction
      ? {
          id: w.auction.id,
          seasonNumber: w.auction.seasonNumber,
          status: w.auction.status,
          winnerElfId: w.auction.winnerElfId,
          bidCount: Object.keys(w.auction.bids).length,
          revealedBids: Object.values(w.auction.bids)
            .filter((b) => b.bidReveal !== null)
            .map((b) => ({ elfId: b.elfId, amount: b.bidReveal })),
        }
      : null,
    elves: w.elves.map((e) => ({
      id: e.id,
      displayName: e.displayName,
      avatar: e.avatar,
      boxPk: e.boxPk,
      signPk: e.signPk,
      entropyCommit: e.entropyCommit,
      entropyRevealed: e.entropyReveal !== null,
      status: e.status,
      xp: e.xp,
      heroPoints: e.heroPoints,
      rank: e.rank,
    })),
    forbiddenEdges: w.forbiddenEdges,
    currentSeason: currentSeason
      ? {
          number: currentSeason.number,
          status: currentSeason.status,
          permutationCommitment: currentSeason.permutationCommitment,
          attempts: currentSeason.attempts,
          revealUnlockAt: currentSeason.revealUnlockAt,
          envelopeCount: Object.keys(currentSeason.envelopes).length,
          confirmationCount: currentSeason.confirmations.length,
        }
      : null,
    eventCount: w.events.length,
    createdAt: w.createdAt,
  };
}
