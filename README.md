# Secret Santa, Sorted — Operation North Pole

> **Prove it's fair. Never see who got whom.**

A cryptographic Secret Santa where everyone gives once, receives once, nobody gets themselves or a forbidden person, nobody sees anyone else's pairing, and anyone can verify the draw was fair without learning who got whom.

---

## Architecture

- **`packages/core`** — Pure TypeScript cryptographic protocol (zero framework imports):
  - `commit.ts` — SHA-256 commitments (salt, entropy, participants, constraints, permutation) & HMAC-SHA256 seed derivation
  - `shuffle.ts` — Hopcroft-Karp bipartite matching feasibility check + SHA-256 counter-stream Fisher-Yates rejection sampling
  - `seal.ts` — Ephemeral X25519 sealed boxes & Ed25519 signing/verification (`tweetnacl`)
  - `tags.ts` — Blinded `HMAC-SHA256(k, recipientId)` tags & Elf-side tag-set verification
  - `events.ts` — Append-only hash-chained event log (`hash = H(prev_hash || type || payload)`)
  - `epochs.ts` — Workshop state machine & Fresh Season epoch isolation
  - `auction.ts` — Sealed commit/reveal Hero Points bids for Rescue Auction
  - `verify.ts` — 4-tick public Ledger verifier & Reveal Day replay audit
- **`apps/web`** — Next.js 15 (App Router), Tailwind CSS v4, Lenis + GSAP ScrollTrigger, Canvas 2D snow, Drizzle ORM schema, and API routes under `/api/workshops/*`.

## Protocol Phases

1. **ENTER (Doors Open)** — Server commits to secret salt `S`. Room key `k` stays in the URL fragment (`#k=...`). Elves generate X25519 + Ed25519 keys client-side and commit entropy `c_i`.
2. **SEED (Snow Globe Reveal)** — Elves reveal entropy `e_i`; server derives `seed = HMAC-SHA256(S, participants_commit || constraints_commit || e_1 || ... || e_n)`.
3. **SHUFFLE (The Dealer)** — Hopcroft-Karp checks feasibility, Fisher-Yates finds a valid permutation, every assignment is sealed to its giver's X25519 public key, and the plaintext mapping is discarded.
4. **UNWRAP & CONFIRM** — Elves decrypt locally, verify rules, compute blinded tag `HMAC(k, recipientId)`, and sign `(epoch, giverId, tag)`. The Ledger shows 4 green ticks and 0 pairings.
5. **REVEAL DAY** — Server publishes `S` and `seed` after gifts are exchanged so anyone can replay the shuffle and verify `permutation_commitment`.

## What This Proves — and What It Doesn't

| Proven | Not Proven / Simulated |
| :--- | :--- |
| Dealer committed to permutation before unwrap | Dealer did not read mapping in memory (roadmap: Bayer-Groth / Circom ZK shuffle) |
| Everyone receives exactly once (distinct signed tags) | Side-channel or metadata leaks at the server |
| No self-gifts or forbidden edges (self-attested, audited on Reveal Day) | Time-lock is simulated via server timestamp (production uses a Pietrzak VDF) |
| Replayable after Reveal Day | Last-revealer entropy bias (mitigated by server salt commitment) |

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Roadmap

- Bayer-Groth verifiable shuffle or Circom ZK circuit
- Real Pietrzak VDF time-lock
- Browser-side / threshold Dealer so no single party ever sees the mapping
- Full Turso/libSQL migration runner & Playwright screenshot CI
