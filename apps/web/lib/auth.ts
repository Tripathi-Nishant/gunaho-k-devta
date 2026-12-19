import { hashString, verifySignature } from "@santa/core";

const CLOCK_WINDOW_MS = 60_000;
const seenNonces = new Map<string, number>();

function pruneNonces(nowMs: number) {
  for (const [nonce, expiresAt] of seenNonces) {
    if (expiresAt < nowMs) {
      seenNonces.delete(nonce);
    }
  }
}

export interface SignedRequestMeta {
  method: string;
  path: string;
  body: string;
  timestamp: string;
  nonce: string;
  signature: string;
  signPublicKey: string;
}

export function buildAuthPayload(
  method: string,
  path: string,
  body: string,
  timestamp: string,
  nonce: string
): string {
  const bodyHash = hashString(body);
  return `${method.toUpperCase()}|${path}|${bodyHash}|${timestamp}|${nonce}`;
}

export function verifySignedRequest(
  meta: SignedRequestMeta,
  nowMs = Date.now()
): { ok: boolean; error?: string } {
  const ts = Number(meta.timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowMs - ts) > CLOCK_WINDOW_MS) {
    return { ok: false, error: "REQUEST_EXPIRED" };
  }

  if (!meta.nonce || meta.nonce.length < 8) {
    return { ok: false, error: "INVALID_NONCE" };
  }

  pruneNonces(nowMs);
  if (seenNonces.has(meta.nonce)) {
    return { ok: false, error: "REPLAY_DETECTED" };
  }

  const payload = buildAuthPayload(
    meta.method,
    meta.path,
    meta.body,
    meta.timestamp,
    meta.nonce
  );

  if (!verifySignature(payload, meta.signature, meta.signPublicKey)) {
    return { ok: false, error: "INVALID_SIGNATURE" };
  }

  seenNonces.set(meta.nonce, nowMs + CLOCK_WINDOW_MS);
  return { ok: true };
}
