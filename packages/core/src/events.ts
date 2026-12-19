import { hashString } from "./commit";

export const GENESIS_HASH = "0".repeat(64);

export interface ChainedEvent {
  seq: number;
  type: string;
  payloadJson: string;
  prevHash: string;
  hash: string;
  createdAt: string;
}

export function computeEventHash(
  prevHash: string,
  type: string,
  payloadJson: string
): string {
  return hashString(`${prevHash}||${type}||${payloadJson}`);
}

export function appendEvent(
  prevEvent: ChainedEvent | null,
  type: string,
  payload: unknown,
  createdAt = new Date().toISOString()
): ChainedEvent {
  const seq = prevEvent ? prevEvent.seq + 1 : 1;
  const prevHash = prevEvent ? prevEvent.hash : GENESIS_HASH;
  const payloadJson = JSON.stringify(payload);
  const hash = computeEventHash(prevHash, type, payloadJson);

  return {
    seq,
    type,
    payloadJson,
    prevHash,
    hash,
    createdAt,
  };
}

export function verifyEventChain(events: ChainedEvent[]): {
  valid: boolean;
  brokenAtSeq: number | null;
} {
  let expectedPrev = GENESIS_HASH;
  for (let i = 0; i < events.length; i++) {
    const evt = events[i]!;
    if (evt.seq !== i + 1) {
      return { valid: false, brokenAtSeq: evt.seq };
    }
    if (evt.prevHash !== expectedPrev) {
      return { valid: false, brokenAtSeq: evt.seq };
    }
    const recomputed = computeEventHash(evt.prevHash, evt.type, evt.payloadJson);
    if (evt.hash !== recomputed) {
      return { valid: false, brokenAtSeq: evt.seq };
    }
    expectedPrev = evt.hash;
  }
  return { valid: true, brokenAtSeq: null };
}
