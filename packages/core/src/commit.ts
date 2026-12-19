import { sha256 } from "@noble/hashes/sha256";
import { hmac } from "@noble/hashes/hmac";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";

export function hashBytes(data: Uint8Array): string {
  return bytesToHex(sha256(data));
}

export function hashString(input: string): string {
  return bytesToHex(sha256(utf8ToBytes(input)));
}

export function hmacSha256Hex(key: Uint8Array, message: string): string {
  return bytesToHex(hmac(sha256, key, utf8ToBytes(message)));
}

export function commitSalt(saltHex: string): string {
  return hashString(`salt:${saltHex}`);
}

export function commitEntropy(entropyHex: string): string {
  return hashString(`entropy:${entropyHex}`);
}

export function verifyEntropyCommit(
  entropyHex: string,
  expectedCommit: string
): boolean {
  return commitEntropy(entropyHex) === expectedCommit;
}

export function commitParticipants(publicKeys: string[]): string {
  const canonical = [...publicKeys].sort().join("|");
  return hashString(`participants:${canonical}`);
}

export interface ForbiddenEdge {
  from: string;
  to: string;
}

export function commitConstraints(edges: ForbiddenEdge[]): string {
  const canonical = edges
    .map((e) => `${e.from}->${e.to}`)
    .sort()
    .join("|");
  return hashString(`constraints:${canonical}`);
}

export function deriveSeed(
  salt: Uint8Array,
  participantsCommit: string,
  constraintsCommit: string,
  entropyByElf: Array<{ elfId: string; entropyHex: string }>
): string {
  const sorted = [...entropyByElf]
    .sort((a, b) => a.elfId.localeCompare(b.elfId))
    .map((e) => `${e.elfId}:${e.entropyHex}`)
    .join("|");
  const message = `${participantsCommit}||${constraintsCommit}||${sorted}`;
  return hmacSha256Hex(salt, message);
}

export function canonicalPermutation(mapping: Record<string, string>): string {
  return Object.keys(mapping)
    .sort()
    .map((giver) => `${giver}->${mapping[giver]}`)
    .join("|");
}

export function commitPermutation(
  mapping: Record<string, string>,
  saltHex: string
): string {
  return hashString(`perm:${canonicalPermutation(mapping)}||${saltHex}`);
}
