"use client";

import { hashString, randomHex, signMessage } from "@santa/core";

export interface ElfIdentity {
  workshopCode: string;
  elfId: string;
  displayName: string;
  boxPublicKey: string;
  boxSecretKey: string;
  signPublicKey: string;
  signSecretKey: string;
  entropyHex: string;
  entropyCommit: string;
  roomKeyHex: string;
}

const PREFIX = "santa_elf_v1:";

export function saveElfIdentity(identity: ElfIdentity): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${PREFIX}${identity.workshopCode.toUpperCase()}`,
      JSON.stringify(identity)
    );
  } catch {
    // Fallback ignored if storage quota is full
  }
}

export function loadElfIdentity(workshopCode: string): ElfIdentity | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      `${PREFIX}${workshopCode.toUpperCase()}`
    );
    return raw ? (JSON.parse(raw) as ElfIdentity) : null;
  } catch {
    return null;
  }
}

export function clearElfIdentity(workshopCode: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(`${PREFIX}${workshopCode.toUpperCase()}`);
}

export function downloadKeyCard(identity: ElfIdentity): void {
  const blob = new Blob([JSON.stringify(identity, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `elf-keycard-${identity.workshopCode}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importKeyCard(
  jsonText: string,
  expectedWorkshopCode?: string
): ElfIdentity {
  const parsed = JSON.parse(jsonText) as Partial<ElfIdentity>;
  if (
    !parsed.workshopCode ||
    !parsed.elfId ||
    !parsed.displayName ||
    !parsed.boxPublicKey ||
    !parsed.boxSecretKey ||
    !parsed.signPublicKey ||
    !parsed.signSecretKey
  ) {
    throw new Error("Invalid Key Card JSON: missing required Elf keys.");
  }
  if (
    expectedWorkshopCode &&
    parsed.workshopCode.toUpperCase() !== expectedWorkshopCode.toUpperCase()
  ) {
    throw new Error(
      `Key Card belongs to Workshop ${parsed.workshopCode}, not ${expectedWorkshopCode}.`
    );
  }
  const normalized: ElfIdentity = {
    workshopCode: parsed.workshopCode.toUpperCase(),
    elfId: parsed.elfId,
    displayName: parsed.displayName,
    boxPublicKey: parsed.boxPublicKey,
    boxSecretKey: parsed.boxSecretKey,
    signPublicKey: parsed.signPublicKey,
    signSecretKey: parsed.signSecretKey,
    entropyHex: parsed.entropyHex ?? "",
    entropyCommit: parsed.entropyCommit ?? "",
    roomKeyHex: parsed.roomKeyHex ?? "",
  };
  saveElfIdentity(normalized);
  return normalized;
}

export function readRoomKeyFromHash(): string {
  if (typeof window === "undefined") return "";
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return params.get("k") ?? "";
}

export async function signedFetch(
  url: string,
  identity: ElfIdentity,
  init: RequestInit = {}
): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const bodyStr = typeof init.body === "string" ? init.body : "";
  const parsedUrl = new URL(url, window.location.origin);
  const timestamp = String(Date.now());
  const nonce = randomHex(12);
  const payload = `${method}|${parsedUrl.pathname}|${hashString(bodyStr)}|${timestamp}|${nonce}`;
  const signature = signMessage(payload, identity.signSecretKey);

  return fetch(url, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      "x-elf-id": identity.elfId,
      "x-auth-timestamp": timestamp,
      "x-auth-nonce": nonce,
      "x-auth-signature": signature,
    },
  });
}
