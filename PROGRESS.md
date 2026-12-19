# Progress Log — Secret Santa, Sorted

## Phase 0: Scaffold (complete)
- [x] `SPEC.md` saved and pushed
- [x] `.gitignore`, `DECISIONS.md`, `PROGRESS.md`
- [x] Root monorepo `package.json` & `tsconfig.base.json`
- [x] `packages/core` scaffold
- [x] `apps/web` Next.js 15 + Tailwind v4 scaffold
- [x] Design tokens & fonts
- [x] Lenis + GSAP motion system & loader ("Sealing envelopes")
- [x] Canvas 2D 3-layer parallax snow
- [x] Empty route shells (`/`, `/create`, `/verify`, `/how-it-works`, `/demo`)
- [x] `npm run build` passes (`@santa/core` tsc + `@santa/web` next build)
- [x] `npm test` passes (6/6 Vitest tests in `@santa/core`)

## Phase 1: Crypto core (complete)
- [x] `commit.ts` — SHA-256 commitments & HMAC seed derivation
- [x] `shuffle.ts` — Hopcroft-Karp feasibility + seeded Fisher-Yates rejection sampling
- [x] `seal.ts` — X25519 sealed boxes & Ed25519 signing/verification
- [x] `tags.ts` — HMAC-SHA256 blinded tags & `verifyTagSetAsElf`
- [x] `events.ts` — Append-only hash-chained event log
- [x] `epochs.ts` — Workshop state machine & Fresh Season helpers
- [x] `auction.ts` — Sealed-bid Rescue Auction commit/reveal & tie-breaking
- [x] `verify.ts` — 4-tick Ledger verifier & Reveal Day replay audit
- [x] `index.ts` — Barrel exports

## Phase 2: Backend (complete)
- [x] `db/schema.ts` — Full Drizzle SQLite schema
- [x] `lib/validation.ts` — Zod validation schemas
- [x] `lib/auth.ts` — Ed25519 request-signature verifier + 60s nonce replay cache
- [x] `lib/rateLimit.ts` — Per-IP rate limiter & `ELF-XXXX` code generator
- [x] `lib/store.ts` — Zero-plaintext runtime workshop store
- [x] `POST /api/workshops`, `GET /api/workshops/[code]`
- [x] `POST /api/workshops/[code]/join`, `/lock`
- [x] `POST /api/workshops/[code]/entropy`, `/deal`, `/confirm`
- [x] `GET /api/workshops/[code]/ledger`

## Phase 3: Landing story (complete)
- [x] `ProgressRail.tsx` — Brass left-edge rail with 6 notches & floating scene counter
- [x] `SleighRoute.tsx` — Scroll-scrubbed SVG dashed path with riding wax-sealed envelope
- [x] `StoryScenes.tsx` — All 6 scenes (`01 The Hat` → `06 Play`)
- [x] `WhatThisProves.tsx` — Honest-scope proven vs not-proven/simulated table
- [x] `WorkshopWallAndFaq.tsx` — Anonymous Wall of Workshops & FAQ accordion
- [x] `app/page.tsx` — Full landing story wired with Hero, counter strip, and footer

## Phase 4 & 5: Core app flow + The Ledger (complete)
- [x] `lib/keystore.ts` — Client-side Elf keystore, `#k=` fragment reader & Key Card export
- [x] `/create` — Telegram Workshop creation wizard + ticket with `#k=` invite link
- [x] `/w/[code]` — Workshop Lobby with keygen, Snow Globe entropy, Lock Doors & Deal
- [x] `/w/[code]/me` — Press-and-hold wax seal, Ed25519-authenticated `GET /envelope`, local X25519 decryption, 3 personal checks, 10s privacy blur & signed `POST /confirm`
- [x] `/w/[code]/ledger` — Live 4-tick public verifier, Verify as an Elf, Reveal Day replay, commitments & hash-chained event log

## Phase 6: Dropout, Fresh Season, Rescue Auction & Reveal Day (complete)
- [x] `GET /api/workshops/[code]/envelope` — Ed25519-authenticated envelope delivery with simulated time-lock & dead-epoch isolation
- [x] `POST /api/workshops/[code]/dropout` & `/dropout/cancel` — 30s Chimney Collapse cancel window
- [x] `POST /api/workshops/[code]/season/fresh` — Dead-epoch isolation, fresh salt & simulated 30s time-lock
- [x] `POST /api/workshops/[code]/auction/bid`, `/reveal`, `/close` — Sealed Hero Points Rescue Auction
- [x] `POST /api/workshops/[code]/reveal-day` & `GET /audit` — Post-gift deterministic replay audit

## Phase 7 & 8: Elf Academy, Verify, Demo & Docs (complete)
- [x] `/how-it-works` — Interactive Elf Academy tamper lab (duplicate tag, forged sig, broken chain)
- [x] `/verify` — Standalone Workshop Ledger lookup by code
- [x] `/demo` — 8-bot real `@santa/core` demo with tamper toggle, Chaos Button (Fresh Season), and Reveal Day replay
- [x] `GET /api/workshops/[code]/stream` — Server-Sent Events live updates wired into `/w/[code]`
- [x] `GET/POST /api/workshops/[code]/wishlist` & `/hotline` — Wishlist & encrypted Santa Hotline routes
- [x] `SleighRun.tsx` — 60fps one-button lobby mini-game + Chimney Collapse & Reveal Day controls in `/w/[code]`
- [x] `packages/core/__tests__/protocol.test.ts` — Vitest suite covering shuffle, sealing, tags, tamper, auction, and replay
- [x] `README.md` — Full documentation, honest scope table, threat model & roadmap

## Hardening & Persistence Pass (complete)
- [x] Drizzle + libSQL/SQLite persistence in `db/index.ts` & `lib/store.ts` (workshops, elves, edges, seasons, envelopes, confirmations, auctions, bids, wishlists, hotline, events)
- [x] Pre-lock Forbidden Pairs matrix (`POST /api/workshops/[code]/constraints` + Lobby UI)
- [x] Private Wishlist + Shipping Address + E2E-encrypted Santa Hotline UI in `/w/[code]/me` (Ed25519 authenticated)
- [x] Ed25519 request-signature enforcement on Head Elf & mutating routes (`verifyElfAuth`), `CONFIRMING -> DROPOUT_PENDING`, cancel-window & <2-Elves guards
- [x] Key Card JSON import UI + `.ics` export + `#k=` fragment preservation + completed Rescue Auction envelope reassignment

## Acceptance Criteria Checklist (from SPEC.md Section 8)
- [ ] 1. 8-Elf draw with 3 forbidden edges succeeds cleanly
- [ ] 2. DB dump contains no plaintext assignment after Dealer finishes
- [ ] 3. Public Ledger shows 4 green ticks and 0 pairings before Reveal Day
- [ ] 4. Tampering with tag / signature / commitment turns matching tick red
- [ ] 5. Fresh Season isolates old epoch & new permutation is statistically independent
- [ ] 6. Rescue Auction completes end-to-end with sealed bids and new tag
- [ ] 7. Reveal Day replay reproduces `permutation_commitment` exactly
- [ ] 8. Responsive at 360px / 768px / 1440px, reduced-motion complete
- [ ] 9. `npm run test`, `npm run lint`, `npm run build`, Playwright all pass
- [ ] 10. Demo mode from landing page to verified draw in < 2 minutes
