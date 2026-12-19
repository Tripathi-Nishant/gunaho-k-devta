import { sha256 } from "@noble/hashes/sha256";
import { utf8ToBytes } from "@noble/hashes/utils";
import type { ForbiddenEdge } from "./commit";

export interface ShuffleResult {
  mapping: Record<string, string>;
  attempts: number;
  method: "rejection" | "matching";
}

export interface FeasibilityResult {
  feasible: boolean;
  maxMatching: number;
  unmatchedElves: string[];
}

function buildForbiddenSet(edges: ForbiddenEdge[]): Set<string> {
  const set = new Set<string>();
  for (const e of edges) {
    set.add(`${e.from}\0${e.to}`);
  }
  return set;
}

/**
 * Deterministic SHA-256 counter-stream PRNG.
 * block_j = SHA256(seed || attempt || j)
 */
function createCounterPrng(seedHex: string, attempt: number) {
  let counter = 0;
  let buffer: Uint8Array = new Uint8Array(0);
  let offset = 0;

  const nextUint32 = (): number => {
    if (offset + 4 > buffer.length) {
      buffer = sha256(utf8ToBytes(`${seedHex}||${attempt}||${counter++}`));
      offset = 0;
    }
    const b0 = buffer[offset] ?? 0;
    const b1 = buffer[offset + 1] ?? 0;
    const b2 = buffer[offset + 2] ?? 0;
    const b3 = buffer[offset + 3] ?? 0;
    offset += 4;
    return (((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0);
  };

  return {
    nextInt(maxExclusive: number): number {
      if (maxExclusive <= 1) return 0;
      const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
      let val = nextUint32();
      while (val >= limit) {
        val = nextUint32();
      }
      return val % maxExclusive;
    },
  };
}

/**
 * Hopcroft-Karp algorithm to check if a valid bijection avoiding
 * self-assignments and forbidden edges exists.
 */
export function checkFeasibility(
  elfIds: string[],
  forbiddenEdges: ForbiddenEdge[]
): FeasibilityResult {
  const ids = [...elfIds].sort();
  const n = ids.length;
  if (n < 2) {
    return { feasible: false, maxMatching: 0, unmatchedElves: ids };
  }

  const forbidden = buildForbiddenSet(forbiddenEdges);
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    const giver = ids[u]!;
    for (let v = 0; v < n; v++) {
      const receiver = ids[v]!;
      if (u !== v && !forbidden.has(`${giver}\0${receiver}`)) {
        adj[u]!.push(v);
      }
    }
  }

  const pairU = new Int32Array(n).fill(-1);
  const pairV = new Int32Array(n).fill(-1);
  const dist = new Int32Array(n);

  const bfs = (): boolean => {
    const queue: number[] = [];
    let found = false;
    for (let u = 0; u < n; u++) {
      if (pairU[u] === -1) {
        dist[u] = 0;
        queue.push(u);
      } else {
        dist[u] = -1;
      }
    }
    for (let head = 0; head < queue.length; head++) {
      const u = queue[head]!;
      for (const v of adj[u]!) {
        const pu = pairV[v]!;
        if (pu === -1) {
          found = true;
        } else if (dist[pu] === -1) {
          dist[pu] = dist[u]! + 1;
          queue.push(pu);
        }
      }
    }
    return found;
  };

  const dfs = (u: number): boolean => {
    for (const v of adj[u]!) {
      const pu = pairV[v]!;
      if (pu === -1 || (dist[pu] === dist[u]! + 1 && dfs(pu))) {
        pairU[u] = v;
        pairV[v] = u;
        return true;
      }
    }
    dist[u] = -1;
    return false;
  };

  let matching = 0;
  while (bfs()) {
    for (let u = 0; u < n; u++) {
      if (pairU[u] === -1 && dfs(u)) {
        matching++;
      }
    }
  }

  const unmatchedElves: string[] = [];
  for (let u = 0; u < n; u++) {
    if (pairU[u] === -1) unmatchedElves.push(ids[u]!);
  }

  return {
    feasible: matching === n,
    maxMatching: matching,
    unmatchedElves,
  };
}

export function isValidPermutation(
  elfIds: string[],
  mapping: Record<string, string>,
  forbiddenEdges: ForbiddenEdge[]
): boolean {
  const expected = new Set(elfIds);
  const givers = Object.keys(mapping);
  if (givers.length !== expected.size) return false;

  const forbidden = buildForbiddenSet(forbiddenEdges);
  const seenReceivers = new Set<string>();

  for (const giver of givers) {
    if (!expected.has(giver)) return false;
    const receiver = mapping[giver];
    if (!receiver || !expected.has(receiver)) return false;
    if (giver === receiver) return false;
    if (forbidden.has(`${giver}\0${receiver}`)) return false;
    if (seenReceivers.has(receiver)) return false;
    seenReceivers.add(receiver);
  }

  return seenReceivers.size === expected.size;
}

/**
 * Seeded Fisher-Yates shuffle with rejection sampling.
 * Throws if the constraint graph is infeasible.
 */
export function shuffleAssignments(
  elfIds: string[],
  forbiddenEdges: ForbiddenEdge[],
  seedHex: string,
  maxAttempts = 5000
): ShuffleResult {
  const ids = [...elfIds].sort();
  const feasibility = checkFeasibility(ids, forbiddenEdges);
  if (!feasibility.feasible) {
    throw new Error(
      `IMPOSSIBLE_DRAW: No valid Secret Santa permutation exists (unmatched: ${feasibility.unmatchedElves.join(", ")})`
    );
  }

  const forbidden = buildForbiddenSet(forbiddenEdges);
  const n = ids.length;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const prng = createCounterPrng(seedHex, attempt);
    const pool = [...ids];
    for (let i = n - 1; i > 0; i--) {
      const j = prng.nextInt(i + 1);
      const tmp = pool[i]!;
      pool[i] = pool[j]!;
      pool[j] = tmp;
    }

    let valid = true;
    const mapping: Record<string, string> = {};
    for (let i = 0; i < n; i++) {
      const giver = ids[i]!;
      const receiver = pool[i]!;
      if (giver === receiver || forbidden.has(`${giver}\0${receiver}`)) {
        valid = false;
        break;
      }
      mapping[giver] = receiver;
    }

    if (valid) {
      return { mapping, attempts: attempt, method: "rejection" };
    }
  }

  // Deterministic randomized matching fallback if rejection sampling exceeds maxAttempts
  const prng = createCounterPrng(seedHex, maxAttempts + 1);
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) {
    const giver = ids[u]!;
    for (let v = 0; v < n; v++) {
      const receiver = ids[v]!;
      if (u !== v && !forbidden.has(`${giver}\0${receiver}`)) {
        adj[u]!.push(v);
      }
    }
    for (let i = adj[u]!.length - 1; i > 0; i--) {
      const j = prng.nextInt(i + 1);
      const tmp = adj[u]![i]!;
      adj[u]![i] = adj[u]![j]!;
      adj[u]![j] = tmp;
    }
  }

  const pairV = new Int32Array(n).fill(-1);
  const dfs = (u: number, visited: Uint8Array): boolean => {
    for (const v of adj[u]!) {
      if (visited[v]) continue;
      visited[v] = 1;
      if (pairV[v] === -1 || dfs(pairV[v]!, visited)) {
        pairV[v] = u;
        return true;
      }
    }
    return false;
  };

  for (let u = 0; u < n; u++) {
    const visited = new Uint8Array(n);
    if (!dfs(u, visited)) {
      throw new Error("IMPOSSIBLE_DRAW: Matching fallback failed unexpectedly");
    }
  }

  const mapping: Record<string, string> = {};
  for (let v = 0; v < n; v++) {
    const u = pairV[v]!;
    mapping[ids[u]!] = ids[v]!;
  }
  return { mapping, attempts: maxAttempts, method: "matching" };
}
