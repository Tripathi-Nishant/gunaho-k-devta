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

export function parseKeyCardJson(
  raw: string,
  expectedWorkshopCode?: string
): ElfIdentity {
  const parsed = JSON.parse(raw) as Partial<ElfIdentity>;
  if (
    !parsed ||
    typeof parsed.workshopCode !== "string" ||
    typeof parsed.elfId !== "string" ||
    typeof parsed.boxSecretKey !== "string" ||
    typeof parsed.signSecretKey !== "string"
  ) {
    throw new Error("INVALID_KEY_CARD: Missing required Elf Key fields.");
  }
  if (
    expectedWorkshopCode &&
    parsed.workshopCode.toUpperCase() !== expectedWorkshopCode.toUpperCase()
  ) {
    throw new Error(
      `KEY_CARD_MISMATCH: This Key Card belongs to Workshop ${parsed.workshopCode}.`
    );
  }
  return {
    workshopCode: parsed.workshopCode.toUpperCase(),
    elfId: parsed.elfId,
    displayName: parsed.displayName ?? "Recovered Elf",
    boxPublicKey: parsed.boxPublicKey ?? "",
    boxSecretKey: parsed.boxSecretKey,
    signPublicKey: parsed.signPublicKey ?? "",
    signSecretKey: parsed.signSecretKey,
    entropyHex: parsed.entropyHex ?? "",
    entropyCommit: parsed.entropyCommit ?? "",
    roomKeyHex: parsed.roomKeyHex ?? "",
  };
}

export function readRoomKeyFromHash(): string {
  if (typeof window === "undefined") return "";
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return params.get("k") ?? "";
}

export function computeElfRank(xp: number): string {
  if (xp >= 900) return "Santa's Right Hand";
  if (xp >= 500) return "Head Elf";
  if (xp >= 250) return "Gift Wrangler";
  if (xp >= 100) return "Toy Maker";
  return "Apprentice Elf";
}
