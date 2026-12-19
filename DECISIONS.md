# Architecture & Design Decisions

All non-obvious decisions made during the build are logged here.

## D001 — Monorepo Layout with npm Workspaces
- **Decision:** Use npm workspaces (`apps/web`, `packages/core`) so judges can run `npm install`, `npm run dev`, and `npm run build` with zero extra tooling.
- **Reason:** Matches the spec's one-command local run requirement on Windows/macOS/Linux.

## D002 — Honest Scope for Time-Lock & Dealer
- **Decision:** The time-lock in Fresh Season and Reveal Day uses a server-enforced timestamp (`reveal_at`) labeled clearly as *"Simulated time-lock. Production uses a Pietrzak VDF."* The Dealer knows the plaintext permutation only in memory during `shuffle.ts` and zeroes buffers afterward.
- **Reason:** Required by SPEC.md Section 4 & honest scope guidelines.

## D003 — URL Fragment Room Key (`#k=...`)
- **Decision:** The room key `k` lives only in the URL fragment (`#k=...`) so browsers never send it to the server in HTTP requests. Tags are computed client-side as `HMAC-SHA256(k, recipientId)`.
- **Reason:** Prevents the server from correlating public tags back to recipient IDs before Reveal Day.

## D004 — Atomic Commit-Per-Component Workflow
- **Decision:** Commit and push each small logical piece immediately to GitHub (`Tripathi-Nishant/gunaho-k-devta`).
- **Reason:** Explicit user instruction for the entire project.
