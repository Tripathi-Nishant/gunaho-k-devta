# Secret Santa, Sorted — Master Specification

## 2. Role, mission and product concept

Build **Secret Santa, Sorted**: a complete, deployable, hackathon-winning product. It is not a demo or a mockup. Every button works, every state is handled, and the UI feels like a premium scroll-driven film.

### Operating rules
- Do not ask questions. Make the best decision, note it in `DECISIONS.md`, and continue.
- Never leave placeholders, TODO stubs, lorem ipsum, fake buttons or dead links.
- Work in the phases from section 8. After each phase run the tests and the production build, fix every error, commit, and update `PROGRESS.md`.
- Be honest in the UI and README about what is real cryptography and what is simulated (the time-lock).

### The product in one line
A Secret Santa where everyone gives once, receives once, nobody gets themselves or a forbidden person, nobody sees anyone else’s pairing, and anyone can verify the draw was fair without learning who got whom.

### The problem, precisely
For participants $P$, produce a function $f: P \to P$ that is:
1. a bijection,
2. has no fixed points,
3. avoids forbidden edges $(x, y)$, and
4. stays secret so each person learns only $f(\text{them})$.

Properties 1 to 3 are constraint satisfaction. Property 4 is access control.

### Core idea
Separate computing from knowing. Layer A computes a valid permutation with a seeded shuffle and rejection sampling. Layer B immediately encrypts each assignment to its giver’s public key, so ciphertexts can be public but only the giver can read their own. The permutation can then be audited without being exposed.

### The dropout problem
Most apps fall apart when someone leaves. This one uses epochs (a dead permutation is never referenced again), a **Fresh Season** re-draw, an optional **Rescue Auction**, and a simulated time-locked reveal.

### The game theme: Operation North Pole
| Real concept | In-world name |
| :--- | :--- |
| Room / event | Workshop (6-character code, such as `ELF-4K9Q`) |
| Organizer | Head Elf |
| Participant | Elf |
| Keypair | Elf Key (a brass key you forge on screen) |
| Encrypted assignment | Sealed Envelope (wax seal) |
| Seed and commitments | Snow Globe Seed, Sealed Ledger Page |
| Verifier page | The Ledger |
| Epoch | Season (Season 1, Season 2, ...) |
| Dropout | A Chimney Collapse |
| Re-draw | Fresh Season |
| Orphan auction | Rescue Auction |
| Final audit | Reveal Day |
| Anonymous chat | Santa Hotline |

Tone: warm, witty, a little theatrical, never childish. Victorian postal service meets a heist film. Brand promise: **Prove it’s fair. Never see who got whom.**

---

## 3. Tech stack and architecture

| Layer | Choice |
| :--- | :--- |
| Framework | Next.js 15 (App Router), TypeScript strict |
| Styling | Tailwind CSS v4 + CSS variables for design tokens |
| Scroll and motion | Lenis, GSAP with ScrollTrigger, SplitType |
| UI micro-motion | Framer Motion |
| Visual effects | Canvas 2D snow system, optional React Three Fiber for one hero object |
| Crypto | `tweetnacl` (X25519 sealed boxes, Ed25519 signatures), `@noble/hashes` (SHA-256, HMAC) |
| Database | Drizzle ORM with libSQL (local file in dev, Turso in production) |
| Realtime | Server-Sent Events from route handlers, with polling fallback |
| Sound | Howler.js, off by default, one toggle |
| Tests | Vitest (crypto + state machine), Playwright (e2e + screenshots) |
| Deploy | Vercel + Turso, one-command local run (`npm run dev`) |

### Architecture rules
- Keys never leave the browser. Secret keys are generated client-side and stored in IndexedDB. Offer an exportable **Key Card** (file + QR).
- The server stores only public keys, ciphertexts, commitments and tags. Never store a plaintext mapping outside the shuffle function’s memory. Zero buffers after use.
- Pure core, thin shell. All protocol logic lives in `packages/core` as pure TypeScript with no framework imports.
- Append-only event log. Every state transition writes a hash-chained event (`hash = H(prev_hash || type || payload)`).
- No accounts. Joining happens through a link with the room key in the URL fragment (`#k=...`).

### Folder structure
```
/apps/web
  /app (marketing story, /create, /w/[code]/*, /verify, /how-it-works, /demo)
  /components (scenes, ui, game, ledger)
  /lib (motion, sound, keystore, sse client)
  /db (schema.ts, migrations)
/packages/core
  shuffle.ts  seal.ts  commit.ts  tags.ts  verify.ts  epochs.ts  auction.ts  events.ts
  __tests__/
/tests/e2e
SPEC.md  DECISIONS.md  PROGRESS.md  README.md
```

---

## 4. Protocol and cryptography spec

1. **ENTER (Doors Open)**: Server creates secret salt `S`, publishes `salt_commitment = SHA256(S)`. Room link has `#k=...` in URL fragment. Elves generate X25519 + Ed25519 keypairs in browser (IndexedDB), publish public keys, name, avatar, forbidden list, and entropy commitment `c_i = SHA256(e_i)`. Locking doors publishes `participants_commitment` and `constraints_commitment`.
2. **SEED (Snow Globe Reveal)**: Elves reveal `e_i`, server verifies against `c_i`. `seed = HMAC-SHA256(S, participants_commitment || constraints_commitment || e_1 || ... || e_n)`.
3. **SHUFFLE (the Dealer)**: Hopcroft-Karp bipartite matching feasibility check first. Seeded Fisher-Yates with SHA-256 counter stream and rejection sampling (fallback to randomized matching sampler after 5000 attempts). Sealed-box encrypt each assignment to giver's X25519 pk. Publish ciphertexts, `permutation_commitment = SHA256(canonical_permutation || S)`, and attempt count. Discard plaintext permutation from memory.
4. **UNWRAP and CONFIRM**: Elves decrypt locally, verify not-self, not-forbidden, matching epoch. Compute `tag = HMAC-SHA256(k, recipientId)`, sign `(epoch, giverId, tag)` with Ed25519, post confirmation. Ledger verifies 4 green ticks from public data only. Elves can also run **Verify as an Elf** locally.
5. **REVEAL DAY**: Server publishes `S` and `seed`. Anyone replays the shuffle and verifies `permutation_commitment`.
6. **Dropouts**:
   - **Fresh Season (default)**: 30s cancel window, increment epoch, mark old season DEAD, discard ciphertexts, new entropy + salt + shuffle, simulated 30s time-lock.
   - **Rescue Auction (optional)**: Sealed Hero Points bids (`H(bid || nonce)`), reveal, winner gets re-encrypted envelope for orphan and posts new tag.

---

## 5. Data model, API and state machine

Tables: `workshops`, `elves`, `forbidden_edges`, `seasons`, `envelopes`, `confirmations`, `auctions`, `bids`, `events`, `xp_ledger`, `badges`, `wishlists`, `hotline_messages`, `guesses`.

State machine:
```
LOBBY -> DOORS_LOCKED -> SEEDING -> SHUFFLED -> CONFIRMING -> SEALED
SEALED -> DROPOUT_PENDING (30s cancel window)
DROPOUT_PENDING -> SEALED (cancelled)
DROPOUT_PENDING -> FRESH_SEASON -> SEEDING
DROPOUT_PENDING -> AUCTION_OPEN -> AUCTION_CLOSED -> REASSIGNED -> SEALED
SEALED -> REVEAL_DAY -> ARCHIVED
```

API routes under `/api/workshops/*` and `/api/demo/seed`, with Ed25519 request signatures, nonce replay protection (60s window), zod validation, and per-IP rate limiting.

---

## 6. Frontend: scroll-animated experience
- Theme: Victorian postal service at midnight (`#0B0D12` night, `#12151C` ink, `#F3E9D2` parchment, `#C8283B` crimson, `#2E8B6F` pine, `#D9A441` brass, `#9FB3C8` frost).
- Fonts: Fraunces / Playfair Display, Inter / Instrument Sans, JetBrains Mono.
- Global motion: Lenis + GSAP ScrollTrigger, loader ("Sealing envelopes" 0–100%), brass rail progress, SVG Sleigh Route, Canvas 2D parallax snow, SplitType reveals, desktop cursor, Framer Motion transitions, opt-in Howler.js sound.
- Landing page: Hero + 6 pinned scrubbed scenes (`01 The Hat`, `02 Seal`, `03 Shuffle`, `04 Prove`, `05 Collapse`, `06 Play`) + Wall of Workshops + FAQ + What this proves + Footer.
- App screens: `/create`, `/w/[code]`, `/w/[code]/draw`, `/w/[code]/me`, `/w/[code]/ledger`, `/verify`, Dropout/Chimney Collapse, Rescue Auction, Santa Hotline, Reveal Day, `/how-it-works` (Elf Academy).

---

## 7. Gamification and extra features
- XP & ranks (Apprentice Elf → Toy Maker → Gift Wrangler → Head Elf → Santa's Right Hand).
- Separate Hero Points (100 starting) for Rescue Auction.
- Room quests, Fairness meter (Nice List), 14+ badges.
- Snow Globe Shake, Guess Your Santa, Gift Hint Cards, Sleigh Run mini-game, Elf Academy tamper lab, countdown + `.ics`, wishlist, OG share cards, PWA, Key Card export/import, Head Elf desk, Chaos Button, `/demo` with 8 bot Elves & Director's panel.

---

## 8. Build phases & acceptance criteria
- Phase 0: Scaffold
- Phase 1: Crypto core (`packages/core`)
- Phase 2: Backend (Drizzle, API, auth, SSE)
- Phase 3: Landing story (Hero + 6 scenes)
- Phase 4: Core app flow (Create, Lobby, Snow Globe, Draw, My Envelope, Confirm)
- Phase 5: The Ledger (`/w/[code]/ledger`, `/verify`)
- Phase 6: Dropout (Chimney Collapse, Fresh Season, simulated time-lock, Rescue Auction)
- Phase 7: Game layer and extras
- Phase 8: Polish and demo (`/demo`, Director's panel, a11y, Lighthouse, README, Playwright screenshots)
