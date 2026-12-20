import { eq } from "drizzle-orm";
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
import { db, ensureDb } from "@/db";
import {
  auctions,
  bids,
  confirmations,
  elves,
  envelopes,
  events,
  forbiddenEdges,
  hotlineMessages,
  seasons,
  wishlists,
  workshops,
} from "@/db/schema";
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

export interface ShippingInfo {
  city?: string;
  address?: string;
  deliveryNote?: string;
}

export interface StoredWishlist {
  items: WishlistItem[];
  shipping: ShippingInfo;
  updatedAt: string;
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
  wishlists: Record<string, StoredWishlist>;
  hotlineMessages: StoredHotlineMessage[];
  guesses: Record<string, string>; // elfId -> guessedSantaId
  events: ChainedEvent[];
  createdAt: string;
}

const cache = new Map<string, StoredWorkshop>();

export async function createWorkshop(input: {
  name: string;
  theme: string;
  giftBudget: string;
  giftDate: string;
}): Promise<StoredWorkshop> {
  await ensureDb();
  let code = generateWorkshopCode();
  while (cache.has(code) || (await loadWorkshopFromDb(code)) !== null) {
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
    guesses: {},
    events: [genesisEvent],
    createdAt: now,
  };

  cache.set(code, workshop);
  await saveWorkshop(workshop);
  return workshop;
}

export async function getWorkshopByCode(
  code: string
): Promise<StoredWorkshop | undefined> {
  const upper = code.toUpperCase();
  const cached = cache.get(upper);
  if (cached) return cached;
  const loaded = await loadWorkshopFromDb(upper);
  if (loaded) {
    cache.set(upper, loaded);
    return loaded;
  }
  return undefined;
}

async function loadWorkshopFromDb(
  code: string
): Promise<StoredWorkshop | null> {
  await ensureDb();
  const rows = await db
    .select()
    .from(workshops)
    .where(eq(workshops.code, code))
    .limit(1);
  const w = rows[0];
  if (!w) return null;

  const elfRows = await db
    .select()
    .from(elves)
    .where(eq(elves.workshopId, w.id));
  const edgeRows = await db
    .select()
    .from(forbiddenEdges)
    .where(eq(forbiddenEdges.workshopId, w.id));
  const seasonRows = await db
    .select()
    .from(seasons)
    .where(eq(seasons.workshopId, w.id));
  const eventRows = await db
    .select()
    .from(events)
    .where(eq(events.workshopId, w.id));
  const hotlineRows = await db
    .select()
    .from(hotlineMessages)
    .where(eq(hotlineMessages.workshopId, w.id));

  const liveSeasons: StoredSeason[] = [];
  const deadSeasons: StoredSeason[] = [];
  let activeAuction: StoredAuction | null = null;

  for (const s of seasonRows) {
    const envRows = await db
      .select()
      .from(envelopes)
      .where(eq(envelopes.seasonId, s.id));
    const confRows = await db
      .select()
      .from(confirmations)
      .where(eq(confirmations.seasonId, s.id));

    const envMap: Record<string, SealedEnvelope> = {};
    for (const e of envRows) {
      if (!e.invalidatedAt) {
        envMap[e.giverId] = JSON.parse(e.ciphertext) as SealedEnvelope;
      }
    }

    const storedSeason: StoredSeason = {
      id: s.id,
      number: s.number,
      status: s.status as StoredSeason["status"],
      seedHex: s.seedHex ?? null,
      permutationCommitment: s.permutationCommitment ?? null,
      attempts: s.attempts ?? null,
      revealUnlockAt: s.revealUnlockAt ?? null,
      envelopes: envMap,
      confirmations: confRows.map((c) => ({
        epoch: s.number,
        giverId: c.giverId,
        tag: c.tag,
        signature: c.signature,
      })),
      createdAt: s.createdAt,
    };

    if (s.status === "DEAD") {
      deadSeasons.push(storedSeason);
    } else {
      liveSeasons.push(storedSeason);
    }

    const aucRows = await db
      .select()
      .from(auctions)
      .where(eq(auctions.seasonId, s.id));
    for (const a of aucRows) {
      const bidRows = await db
        .select()
        .from(bids)
        .where(eq(bids.auctionId, a.id));
      const bidMap: Record<string, StoredAuctionBid> = {};
      for (const b of bidRows) {
        bidMap[b.elfId] = {
          elfId: b.elfId,
          bidCommit: b.bidCommit,
          bidReveal: b.bidReveal ?? null,
          nonce: b.nonce ?? null,
        };
      }
      activeAuction = {
        id: a.id,
        seasonNumber: s.number,
        orphanElfId: a.orphanElfId,
        freedSantaId: null,
        status: a.status as StoredAuction["status"],
        winnerElfId: a.winnerElfId ?? null,
        bids: bidMap,
        createdAt: a.createdAt,
      };
    }
  }

  const wishlistMap: Record<string, StoredWishlist> = {};
  for (const elf of elfRows) {
    const wlRows = await db
      .select()
      .from(wishlists)
      .where(eq(wishlists.elfId, elf.id))
      .limit(1);
    const wl = wlRows[0];
    if (wl) {
      wishlistMap[elf.id] = {
        items: JSON.parse(wl.itemsJson) as WishlistItem[],
        shipping: JSON.parse(wl.shippingJson) as ShippingInfo,
        updatedAt: wl.updatedAt,
      };
    }
  }

  const seasonNumberById = new Map(seasonRows.map((s) => [s.id, s.number]));

  return {
    id: w.id,
    code: w.code,
    name: w.name,
    theme: w.theme,
    giftBudget: w.giftBudget,
    giftDate: w.giftDate,
    status: w.status as WorkshopStatus,
    currentEpoch: w.currentEpoch,
    salt: w.salt,
    saltCommitment: w.saltCommitment,
    participantsCommitment: w.participantsCommitment ?? null,
    constraintsCommitment: w.constraintsCommitment ?? null,
    revealAt: w.revealAt ?? null,
    headElfId: w.headElfId ?? null,
    pendingDropoutElfId: w.pendingDropoutElfId ?? null,
    dropoutCancelUntil: w.dropoutCancelUntil ?? null,
    elves: elfRows.map((e) => ({
      id: e.id,
      displayName: e.displayName,
      avatar: e.avatar,
      boxPk: e.boxPk,
      signPk: e.signPk,
      entropyCommit: e.entropyCommit,
      entropyReveal: e.entropyReveal ?? null,
      status: e.status as StoredElf["status"],
      xp: e.xp,
      heroPoints: e.heroPoints,
      rank: e.rank,
      joinedAt: e.joinedAt,
    })),
    forbiddenEdges: edgeRows.map((e) => ({
      from: e.fromElfId,
      to: e.toElfId,
    })),
    seasons: liveSeasons,
    deadSeasons,
    auction: activeAuction,
    wishlists: wishlistMap,
    hotlineMessages: hotlineRows.map((m) => ({
      id: m.id,
      seasonNumber: seasonNumberById.get(m.seasonId) ?? w.currentEpoch,
      toElfId: m.toElfId,
      ciphertext: m.ciphertext,
      mailboxId: m.mailboxId,
      replyPk: m.replyPk,
      createdAt: m.createdAt,
    })),
    guesses: {},
    events: eventRows
      .sort((a, b) => a.seq - b.seq)
      .map((ev, idx) => ({
        seq: idx + 1,
        type: ev.type,
        payloadJson: ev.payloadJson,
        prevHash: ev.prevHash,
        hash: ev.hash,
        createdAt: ev.createdAt,
      })),
    createdAt: w.createdAt,
  };
}

export async function saveWorkshop(w: StoredWorkshop): Promise<void> {
  await ensureDb();
  cache.set(w.code, w);

  await db
    .insert(workshops)
    .values({
      id: w.id,
      code: w.code,
      name: w.name,
      theme: w.theme,
      giftBudget: w.giftBudget,
      giftDate: w.giftDate,
      status: w.status,
      currentEpoch: w.currentEpoch,
      salt: w.salt,
      saltCommitment: w.saltCommitment,
      participantsCommitment: w.participantsCommitment,
      constraintsCommitment: w.constraintsCommitment,
      revealAt: w.revealAt,
      headElfId: w.headElfId,
      pendingDropoutElfId: w.pendingDropoutElfId,
      dropoutCancelUntil: w.dropoutCancelUntil,
      createdAt: w.createdAt,
    })
    .onConflictDoUpdate({
      target: workshops.id,
      set: {
        status: w.status,
        currentEpoch: w.currentEpoch,
        salt: w.salt,
        saltCommitment: w.saltCommitment,
        participantsCommitment: w.participantsCommitment,
        constraintsCommitment: w.constraintsCommitment,
        revealAt: w.revealAt,
        headElfId: w.headElfId,
        pendingDropoutElfId: w.pendingDropoutElfId,
        dropoutCancelUntil: w.dropoutCancelUntil,
      },
    });

  for (const e of w.elves) {
    await db
      .insert(elves)
      .values({
        id: e.id,
        workshopId: w.id,
        displayName: e.displayName,
        avatar: e.avatar,
        boxPk: e.boxPk,
        signPk: e.signPk,
        entropyCommit: e.entropyCommit,
        entropyReveal: e.entropyReveal,
        status: e.status,
        xp: e.xp,
        heroPoints: e.heroPoints,
        rank: e.rank,
        joinedAt: e.joinedAt,
      })
      .onConflictDoUpdate({
        target: elves.id,
        set: {
          entropyCommit: e.entropyCommit,
          entropyReveal: e.entropyReveal,
          status: e.status,
          xp: e.xp,
          heroPoints: e.heroPoints,
          rank: e.rank,
        },
      });
  }

  await db.delete(forbiddenEdges).where(eq(forbiddenEdges.workshopId, w.id));
  for (const edge of w.forbiddenEdges) {
    await db.insert(forbiddenEdges).values({
      workshopId: w.id,
      fromElfId: edge.from,
      toElfId: edge.to,
    });
  }

  const allSeasons = [...w.seasons, ...w.deadSeasons];
  for (const s of allSeasons) {
    await db
      .insert(seasons)
      .values({
        id: s.id,
        workshopId: w.id,
        number: s.number,
        status: s.status,
        seedHex: s.seedHex,
        seedCommitment: s.permutationCommitment,
        permutationCommitment: s.permutationCommitment,
        attempts: s.attempts,
        revealUnlockAt: s.revealUnlockAt,
        createdAt: s.createdAt,
      })
      .onConflictDoUpdate({
        target: seasons.id,
        set: {
          status: s.status,
          seedHex: s.seedHex,
          permutationCommitment: s.permutationCommitment,
          attempts: s.attempts,
          revealUnlockAt: s.revealUnlockAt,
        },
      });

    for (const [giverId, sealed] of Object.entries(s.envelopes)) {
      await db
        .insert(envelopes)
        .values({
          seasonId: s.id,
          giverId,
          ciphertext: JSON.stringify(sealed),
          invalidatedAt: null,
        })
        .onConflictDoUpdate({
          target: [envelopes.seasonId, envelopes.giverId],
          set: {
            ciphertext: JSON.stringify(sealed),
            invalidatedAt: null,
          },
        });
    }

    for (const c of s.confirmations) {
      await db
        .insert(confirmations)
        .values({
          seasonId: s.id,
          giverId: c.giverId,
          tag: c.tag,
          signature: c.signature,
          createdAt: new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: [confirmations.seasonId, confirmations.giverId],
          set: {
            tag: c.tag,
            signature: c.signature,
          },
        });
    }
  }

  if (w.auction) {
    const targetSeason = allSeasons.find(
      (s) => s.number === w.auction!.seasonNumber
    );
    if (targetSeason) {
      await db
        .insert(auctions)
        .values({
          id: w.auction.id,
          seasonId: targetSeason.id,
          orphanElfId: w.auction.orphanElfId,
          status: w.auction.status,
          winnerElfId: w.auction.winnerElfId,
          createdAt: w.auction.createdAt,
        })
        .onConflictDoUpdate({
          target: auctions.id,
          set: {
            status: w.auction.status,
            winnerElfId: w.auction.winnerElfId,
          },
        });

      for (const b of Object.values(w.auction.bids)) {
        await db
          .insert(bids)
          .values({
            auctionId: w.auction.id,
            elfId: b.elfId,
            bidCommit: b.bidCommit,
            bidReveal: b.bidReveal,
            nonce: b.nonce,
          })
          .onConflictDoUpdate({
            target: [bids.auctionId, bids.elfId],
            set: {
              bidCommit: b.bidCommit,
              bidReveal: b.bidReveal,
              nonce: b.nonce,
            },
          });
      }
    }
  }

  for (const [elfId, wl] of Object.entries(w.wishlists)) {
    await db
      .insert(wishlists)
      .values({
        elfId,
        itemsJson: JSON.stringify(wl.items),
        shippingJson: JSON.stringify(wl.shipping),
        updatedAt: wl.updatedAt,
      })
      .onConflictDoUpdate({
        target: wishlists.elfId,
        set: {
          itemsJson: JSON.stringify(wl.items),
          shippingJson: JSON.stringify(wl.shipping),
          updatedAt: wl.updatedAt,
        },
      });
  }

  for (const m of w.hotlineMessages) {
    const targetSeason = allSeasons.find((s) => s.number === m.seasonNumber);
    if (targetSeason) {
      await db
        .insert(hotlineMessages)
        .values({
          id: m.id,
          workshopId: w.id,
          seasonId: targetSeason.id,
          toElfId: m.toElfId,
          ciphertext: m.ciphertext,
          mailboxId: m.mailboxId,
          replyPk: m.replyPk,
          createdAt: m.createdAt,
        })
        .onConflictDoNothing();
    }
  }

  const existingEvents = await db
    .select()
    .from(events)
    .where(eq(events.workshopId, w.id));
  if (w.events.length > existingEvents.length) {
    for (const ev of w.events.slice(existingEvents.length)) {
      await db.insert(events).values({
        workshopId: w.id,
        type: ev.type,
        payloadJson: ev.payloadJson,
        prevHash: ev.prevHash,
        hash: ev.hash,
        createdAt: ev.createdAt,
      });
    }
  }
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
  const currentSeason =
    w.seasons.find((s) => s.number === w.currentEpoch) ?? null;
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
