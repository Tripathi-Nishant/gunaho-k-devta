# Progress Log — Secret Santa, Sorted

## Phase 0: Scaffold (in progress)
- [x] `SPEC.md` saved and pushed
- [x] `.gitignore`, `DECISIONS.md`, `PROGRESS.md`
- [ ] Root monorepo `package.json` & `tsconfig.base.json`
- [ ] `packages/core` scaffold
- [ ] `apps/web` Next.js 15 + Tailwind v4 scaffold
- [ ] Design tokens & fonts
- [ ] Lenis + GSAP motion system & loader ("Sealing envelopes")
- [ ] Canvas 2D 3-layer parallax snow
- [ ] Empty route shells (`/`, `/create`, `/verify`, `/how-it-works`, `/demo`, `/w/[code]/*`)
- [ ] `npm run build` passes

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
