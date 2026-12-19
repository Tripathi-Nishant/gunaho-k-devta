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

export function verifyElfAuth(
  request: Request,
  workshop: {
    headElfId: string | null;
    elves: Array<{ id: string; signPk: string; status: string }>;
  },
  bodyStr: string,
  options: { requireHeadElf?: boolean; allowElfIds?: string[] } = {}
): { ok: true; elfId: string } | { ok: false; status: number; error: string } {
  const url = new URL(request.url);
  const elfId = request.headers.get("x-elf-id");
  const timestamp = request.headers.get("x-auth-timestamp") ?? "";
  const nonce = request.headers.get("x-auth-nonce") ?? "";
  const signature = request.headers.get("x-auth-signature") ?? "";

  if (!elfId) {
    return { ok: false, status: 401, error: "MISSING_ELF_AUTH" };
  }

  const elf = workshop.elves.find(
    (e) => e.id === elfId && e.status !== "DROPPED"
  );
  if (!elf) {
    return { ok: false, status: 401, error: "ELF_NOT_ACTIVE" };
  }

  if (options.requireHeadElf && workshop.headElfId !== elfId) {
    if (!options.allowElfIds || !options.allowElfIds.includes(elfId)) {
      return { ok: false, status: 403, error: "HEAD_ELF_REQUIRED" };
    }
  } else if (options.allowElfIds && !options.allowElfIds.includes(elfId)) {
    return { ok: false, status: 403, error: "FORBIDDEN_CALLER" };
  }

  const res = verifySignedRequest({
    method: request.method,
    path: url.pathname,
    body: bodyStr,
    timestamp,
    nonce,
    signature,
    signPublicKey: elf.signPk,
  });

  if (!res.ok) {
    return { ok: false, status: 401, error: res.error ?? "UNAUTHORIZED" };
  }

  return { ok: true, elfId };
}
