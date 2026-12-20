import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";

export const workshops = sqliteTable("workshops", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  theme: text("theme").notNull().default("victorian-night"),
  giftBudget: text("gift_budget").notNull().default("$25"),
  giftDate: text("gift_date").notNull(),
  status: text("status").notNull().default("LOBBY"),
  currentEpoch: integer("current_epoch").notNull().default(1),
  salt: text("salt").notNull(), // Server secret until Reveal Day
  saltCommitment: text("salt_commitment").notNull(),
  participantsCommitment: text("participants_commitment"),
  constraintsCommitment: text("constraints_commitment"),
  revealAt: text("reveal_at"),
  headElfId: text("head_elf_id"),
  pendingDropoutElfId: text("pending_dropout_elf_id"),
  dropoutCancelUntil: text("dropout_cancel_until"),
  createdAt: text("created_at").notNull(),
});

export const elves = sqliteTable("elves", {
  id: text("id").primaryKey(),
  workshopId: text("workshop_id")
    .notNull()
    .references(() => workshops.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  avatar: text("avatar").notNull().default("elf-brass"),
  boxPk: text("box_pk").notNull(),
  signPk: text("sign_pk").notNull(),
  entropyCommit: text("entropy_commit").notNull(),
  entropyReveal: text("entropy_reveal"),
  status: text("status").notNull().default("ACTIVE"), // ACTIVE | ABSENT | DROPPED
  xp: integer("xp").notNull().default(0),
  heroPoints: integer("hero_points").notNull().default(100),
  rank: text("rank").notNull().default("Apprentice Elf"),
  joinedAt: text("joined_at").notNull(),
});

export const forbiddenEdges = sqliteTable(
  "forbidden_edges",
  {
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    fromElfId: text("from_elf_id")
      .notNull()
      .references(() => elves.id, { onDelete: "cascade" }),
    toElfId: text("to_elf_id")
      .notNull()
      .references(() => elves.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({
      columns: [table.workshopId, table.fromElfId, table.toElfId],
    }),
  ]
);

export const seasons = sqliteTable("seasons", {
  id: text("id").primaryKey(),
  workshopId: text("workshop_id")
    .notNull()
    .references(() => workshops.id, { onDelete: "cascade" }),
  number: integer("number").notNull(),
  status: text("status").notNull().default("LIVE"), // LIVE | DEAD | SEALED | REVEALED
  seedHex: text("seed_hex"),
  seedCommitment: text("seed_commitment"),
  permutationCommitment: text("permutation_commitment"),
  attempts: integer("attempts"),
  revealUnlockAt: text("reveal_unlock_at"),
  createdAt: text("created_at").notNull(),
});

export const envelopes = sqliteTable(
  "envelopes",
  {
    seasonId: text("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    giverId: text("giver_id")
      .notNull()
      .references(() => elves.id, { onDelete: "cascade" }),
    ciphertext: text("ciphertext").notNull(),
    invalidatedAt: text("invalidated_at"),
  },
  (table) => [primaryKey({ columns: [table.seasonId, table.giverId] })]
);

export const confirmations = sqliteTable(
  "confirmations",
  {
    seasonId: text("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    giverId: text("giver_id")
      .notNull()
      .references(() => elves.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
    signature: text("signature").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.seasonId, table.giverId] })]
);

export const auctions = sqliteTable("auctions", {
  id: text("id").primaryKey(),
  seasonId: text("season_id")
    .notNull()
    .references(() => seasons.id, { onDelete: "cascade" }),
  orphanElfId: text("orphan_elf_id")
    .notNull()
    .references(() => elves.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("OPEN"), // OPEN | CLOSED | REASSIGNED
  winnerElfId: text("winner_elf_id"),
  createdAt: text("created_at").notNull(),
});

export const bids = sqliteTable(
  "bids",
  {
    auctionId: text("auction_id")
      .notNull()
      .references(() => auctions.id, { onDelete: "cascade" }),
    elfId: text("elf_id")
      .notNull()
      .references(() => elves.id, { onDelete: "cascade" }),
    bidCommit: text("bid_commit").notNull(),
    bidReveal: integer("bid_reveal"),
    nonce: text("nonce"),
  },
  (table) => [primaryKey({ columns: [table.auctionId, table.elfId] })]
);

export const events = sqliteTable("events", {
  seq: integer("seq").primaryKey({ autoIncrement: true }),
  workshopId: text("workshop_id")
    .notNull()
    .references(() => workshops.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  payloadJson: text("payload_json").notNull(),
  prevHash: text("prev_hash").notNull(),
  hash: text("hash").notNull(),
  createdAt: text("created_at").notNull(),
});

export const xpLedger = sqliteTable("xp_ledger", {
  id: text("id").primaryKey(),
  elfId: text("elf_id")
    .notNull()
    .references(() => elves.id, { onDelete: "cascade" }),
  delta: integer("delta").notNull(),
  reason: text("reason").notNull(),
  createdAt: text("created_at").notNull(),
});

export const badges = sqliteTable(
  "badges",
  {
    elfId: text("elf_id")
      .notNull()
      .references(() => elves.id, { onDelete: "cascade" }),
    badgeKey: text("badge_key").notNull(),
    earnedAt: text("earned_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.elfId, table.badgeKey] })]
);

export const wishlists = sqliteTable("wishlists", {
  elfId: text("elf_id")
    .primaryKey()
    .references(() => elves.id, { onDelete: "cascade" }),
  itemsJson: text("items_json").notNull().default("[]"),
  shippingJson: text("shipping_json").notNull().default("{}"),
  updatedAt: text("updated_at").notNull(),
});

export const hotlineMessages = sqliteTable("hotline_messages", {
  id: text("id").primaryKey(),
  workshopId: text("workshop_id")
    .notNull()
    .references(() => workshops.id, { onDelete: "cascade" }),
  seasonId: text("season_id")
    .notNull()
    .references(() => seasons.id, { onDelete: "cascade" }),
  toElfId: text("to_elf_id")
    .notNull()
    .references(() => elves.id, { onDelete: "cascade" }),
  ciphertext: text("ciphertext").notNull(),
  mailboxId: text("mailbox_id").notNull(),
  replyPk: text("reply_pk").notNull(),
  createdAt: text("created_at").notNull(),
});

export const guesses = sqliteTable(
  "guesses",
  {
    elfId: text("elf_id")
      .notNull()
      .references(() => elves.id, { onDelete: "cascade" }),
    guessedSantaId: text("guessed_santa_id")
      .notNull()
      .references(() => elves.id, { onDelete: "cascade" }),
    correct: integer("correct").notNull().default(0),
    points: integer("points").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.elfId] })]
);
