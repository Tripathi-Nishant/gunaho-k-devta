import { hmac } from "@noble/hashes/hmac";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";
import { signMessage, verifySignature } from "./seal";

export interface ElfConfirmation {
  epoch: number;
  giverId: string;
  tag: string;
  signature: string;
}

export function computeBlindedTag(
  roomKeyHex: string,
  recipientId: string
): string {
  const key = hexToBytes(roomKeyHex);
  return bytesToHex(hmac(sha256, key, utf8ToBytes(`tag:${recipientId}`)));
}

export function confirmationMessage(
  epoch: number,
  giverId: string,
  tag: string
): string {
  return `confirm:${epoch}:${giverId}:${tag}`;
}

export function signConfirmation(
  epoch: number,
  giverId: string,
  tag: string,
  signSecretKeyHex: string
): ElfConfirmation {
  const signature = signMessage(
    confirmationMessage(epoch, giverId, tag),
    signSecretKeyHex
  );
  return { epoch, giverId, tag, signature };
}

export function verifyConfirmationSignature(
  confirmation: ElfConfirmation,
  signPublicKeyHex: string
): boolean {
  return verifySignature(
    confirmationMessage(
      confirmation.epoch,
      confirmation.giverId,
      confirmation.tag
    ),
    confirmation.signature,
    signPublicKeyHex
  );
}

/**
 * Used by "Verify as an Elf": recomputes HMAC(k, p) for every participant p
 * and verifies that the published tag set equals it exactly.
 */
export function verifyTagSetAsElf(
  roomKeyHex: string,
  participantIds: string[],
  publishedTags: string[]
): { valid: boolean; missingCount: number; extraCount: number } {
  const expected = new Set(
    participantIds.map((id) => computeBlindedTag(roomKeyHex, id))
  );
  const actual = new Set(publishedTags);

  let missingCount = 0;
  for (const tag of expected) {
    if (!actual.has(tag)) missingCount++;
  }
  let extraCount = 0;
  for (const tag of actual) {
    if (!expected.has(tag)) extraCount++;
  }

  return {
    valid:
      missingCount === 0 &&
      extraCount === 0 &&
      publishedTags.length === participantIds.length &&
      actual.size === publishedTags.length,
    missingCount,
    extraCount,
  };
}
