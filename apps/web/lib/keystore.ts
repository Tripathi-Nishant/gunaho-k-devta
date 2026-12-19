"use client";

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

export function readRoomKeyFromHash(): string {
  if (typeof window === "undefined") return "";
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return params.get("k") ?? "";
}
