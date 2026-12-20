import nacl from "tweetnacl";
import { bytesToHex, hexToBytes, utf8ToBytes, bytesToUtf8 } from "@noble/hashes/utils";

export interface ElfBoxKeypair {
  publicKey: string; // hex
  secretKey: string; // hex
}

export interface ElfSignKeypair {
  publicKey: string; // hex
  secretKey: string; // hex
}

export interface EnvelopePayload {
  recipientId: string;
  recipientName: string;
  epoch: number;
  nonce: string;
}

export interface SealedEnvelope {
  ephemeralPublicKey: string; // hex
  nonce: string; // hex
  ciphertext: string; // hex
}

export function generateBoxKeypair(): ElfBoxKeypair {
  const kp = nacl.box.keyPair();
  return {
    publicKey: bytesToHex(kp.publicKey),
    secretKey: bytesToHex(kp.secretKey),
  };
}

export function generateSignKeypair(): ElfSignKeypair {
  const kp = nacl.sign.keyPair();
  return {
    publicKey: bytesToHex(kp.publicKey),
    secretKey: bytesToHex(kp.secretKey),
  };
}

/**
 * Encrypts a JSON payload using an ephemeral X25519 keypair so the sender
 * cannot be linked to the ciphertext.
 */
export function sealEnvelope(
  payload: EnvelopePayload,
  recipientBoxPublicKeyHex: string
): SealedEnvelope {
  const eph = nacl.box.keyPair();
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const message = utf8ToBytes(JSON.stringify(payload));
  const recipientPk = hexToBytes(recipientBoxPublicKeyHex);

  const boxed = nacl.box(message, nonce, recipientPk, eph.secretKey);
  eph.secretKey.fill(0);

  return {
    ephemeralPublicKey: bytesToHex(eph.publicKey),
    nonce: bytesToHex(nonce),
    ciphertext: bytesToHex(boxed),
  };
}

export function openEnvelope(
  sealed: SealedEnvelope,
  recipientBoxSecretKeyHex: string
): EnvelopePayload {
  const ephPk = hexToBytes(sealed.ephemeralPublicKey);
  const nonce = hexToBytes(sealed.nonce);
  const ciphertext = hexToBytes(sealed.ciphertext);
  const secretKey = hexToBytes(recipientBoxSecretKeyHex);

  const opened = nacl.box.open(ciphertext, nonce, ephPk, secretKey);
  if (!opened) {
    throw new Error("DECRYPTION_FAILED: Invalid key or tampered envelope");
  }
  return JSON.parse(bytesToUtf8(opened)) as EnvelopePayload;
}

export function sealText(
  plaintext: string,
  recipientBoxPublicKeyHex: string
): SealedEnvelope {
  const eph = nacl.box.keyPair();
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const message = utf8ToBytes(plaintext);
  const recipientPk = hexToBytes(recipientBoxPublicKeyHex);

  const boxed = nacl.box(message, nonce, recipientPk, eph.secretKey);
  eph.secretKey.fill(0);

  return {
    ephemeralPublicKey: bytesToHex(eph.publicKey),
    nonce: bytesToHex(nonce),
    ciphertext: bytesToHex(boxed),
  };
}

export function openText(
  sealed: SealedEnvelope,
  recipientBoxSecretKeyHex: string
): string {
  const ephPk = hexToBytes(sealed.ephemeralPublicKey);
  const nonce = hexToBytes(sealed.nonce);
  const ciphertext = hexToBytes(sealed.ciphertext);
  const secretKey = hexToBytes(recipientBoxSecretKeyHex);

  const opened = nacl.box.open(ciphertext, nonce, ephPk, secretKey);
  if (!opened) {
    throw new Error("DECRYPTION_FAILED: Invalid key or tampered message");
  }
  return bytesToUtf8(opened);
}

export function signMessage(message: string, signSecretKeyHex: string): string {
  const sig = nacl.sign.detached(
    utf8ToBytes(message),
    hexToBytes(signSecretKeyHex)
  );
  return bytesToHex(sig);
}

export function verifySignature(
  message: string,
  signatureHex: string,
  signPublicKeyHex: string
): boolean {
  try {
    return nacl.sign.detached.verify(
      utf8ToBytes(message),
      hexToBytes(signatureHex),
      hexToBytes(signPublicKeyHex)
    );
  } catch {
    return false;
  }
}

export function randomHex(byteLength = 32): string {
  return bytesToHex(nacl.randomBytes(byteLength));
}
