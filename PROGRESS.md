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
