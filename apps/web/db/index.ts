import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.TURSO_DATABASE_URL || "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN;

export const client = createClient({
  url,
  ...(authToken ? { authToken } : {}),
});

export const db = drizzle(client, { schema });

let initialized: Promise<void> | null = null;

export function ensureDb(): Promise<void> {
  if (initialized) return initialized;
  initialized = (async () => {
    const statements = [
      `CREATE TABLE IF NOT EXISTS workshops (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        theme TEXT NOT NULL DEFAULT 'victorian-night',
        gift_budget TEXT NOT NULL DEFAULT '$25',
        gift_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'LOBBY',
        current_epoch INTEGER NOT NULL DEFAULT 1,
        salt TEXT NOT NULL,
        salt_commitment TEXT NOT NULL,
        participants_commitment TEXT,
        constraints_commitment TEXT,
        reveal_at TEXT,
        head_elf_id TEXT,
        pending_dropout_elf_id TEXT,
        dropout_cancel_until TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS elves (
        id TEXT PRIMARY KEY,
        workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
        display_name TEXT NOT NULL,
        avatar TEXT NOT NULL DEFAULT 'elf-brass',
        box_pk TEXT NOT NULL,
        sign_pk TEXT NOT NULL,
        entropy_commit TEXT NOT NULL,
        entropy_reveal TEXT,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        xp INTEGER NOT NULL DEFAULT 0,
        hero_points INTEGER NOT NULL DEFAULT 100,
        rank TEXT NOT NULL DEFAULT 'Apprentice Elf',
        joined_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS forbidden_edges (
        workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
        from_elf_id TEXT NOT NULL REFERENCES elves(id) ON DELETE CASCADE,
        to_elf_id TEXT NOT NULL REFERENCES elves(id) ON DELETE CASCADE,
        PRIMARY KEY (workshop_id, from_elf_id, to_elf_id)
      )`,
      `CREATE TABLE IF NOT EXISTS seasons (
        id TEXT PRIMARY KEY,
        workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
        number INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'LIVE',
        seed_hex TEXT,
        seed_commitment TEXT,
        permutation_commitment TEXT,
        attempts INTEGER,
        reveal_unlock_at TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS envelopes (
        season_id TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
        giver_id TEXT NOT NULL REFERENCES elves(id) ON DELETE CASCADE,
        ciphertext TEXT NOT NULL,
        invalidated_at TEXT,
        PRIMARY KEY (season_id, giver_id)
      )`,
      `CREATE TABLE IF NOT EXISTS confirmations (
        season_id TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
        giver_id TEXT NOT NULL REFERENCES elves(id) ON DELETE CASCADE,
        tag TEXT NOT NULL,
        signature TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (season_id, giver_id)
      )`,
      `CREATE TABLE IF NOT EXISTS auctions (
        id TEXT PRIMARY KEY,
        season_id TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
        orphan_elf_id TEXT NOT NULL REFERENCES elves(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'OPEN',
        winner_elf_id TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS bids (
        auction_id TEXT NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
        elf_id TEXT NOT NULL REFERENCES elves(id) ON DELETE CASCADE,
        bid_commit TEXT NOT NULL,
        bid_reveal INTEGER,
        nonce TEXT,
        PRIMARY KEY (auction_id, elf_id)
      )`,
      `CREATE TABLE IF NOT EXISTS events (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        prev_hash TEXT NOT NULL,
        hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS wishlists (
        elf_id TEXT PRIMARY KEY REFERENCES elves(id) ON DELETE CASCADE,
        items_json TEXT NOT NULL DEFAULT '[]',
        shipping_json TEXT NOT NULL DEFAULT '{}',
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS hotline_messages (
        id TEXT PRIMARY KEY,
        workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
        season_id TEXT NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
        to_elf_id TEXT NOT NULL REFERENCES elves(id) ON DELETE CASCADE,
        ciphertext TEXT NOT NULL,
        mailbox_id TEXT NOT NULL,
        reply_pk TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
    ];
    for (const sql of statements) {
      await client.execute(sql);
    }
  })();
  return initialized;
}
