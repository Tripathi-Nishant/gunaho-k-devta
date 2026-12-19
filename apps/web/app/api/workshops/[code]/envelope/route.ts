import { NextResponse } from "next/server";
import { verifySignedRequest } from "@/lib/auth";
import { getWorkshopByCode } from "@/lib/store";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  const url = new URL(request.url);
  const elfId = request.headers.get("x-elf-id") ?? url.searchParams.get("elfId");
  const timestamp = request.headers.get("x-auth-timestamp") ?? "";
  const nonce = request.headers.get("x-auth-nonce") ?? "";
  const signature = request.headers.get("x-auth-signature") ?? "";

  if (!elfId) {
    return NextResponse.json({ error: "MISSING_ELF_ID" }, { status: 400 });
  }

  const elf = workshop.elves.find((e) => e.id === elfId);
  if (!elf || elf.status === "DROPPED") {
    return NextResponse.json({ error: "ELF_NOT_ACTIVE" }, { status: 404 });
  }

  const auth = verifySignedRequest({
    method: "GET",
    path: url.pathname,
    body: "",
    timestamp,
    nonce,
    signature,
    signPublicKey: elf.signPk,
  });

  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  // Only return the current LIVE/SEALED season's envelope; DEAD seasons are never served
  const season = workshop.seasons.find(
    (s) => s.number === workshop.currentEpoch && s.status !== "DEAD"
  );
  if (!season) {
    return NextResponse.json({ error: "NO_ACTIVE_SEASON" }, { status: 409 });
  }

  // Respect simulated time-lock if active
  if (
    season.revealUnlockAt &&
    Date.now() < new Date(season.revealUnlockAt).getTime()
  ) {
    return NextResponse.json(
      {
        error: "TIME_LOCKED",
        revealUnlockAt: season.revealUnlockAt,
        note: "Simulated time-lock. Production uses a Pietrzak VDF.",
      },
      { status: 423 }
    );
  }

  const sealed = season.envelopes[elf.id];
  if (!sealed) {
    return NextResponse.json({ error: "ENVELOPE_NOT_FOUND" }, { status: 404 });
  }

  const alreadyConfirmed = season.confirmations.some(
    (c) => c.giverId === elf.id
  );

  return NextResponse.json({
    epoch: season.number,
    status: season.status,
    sealed,
    alreadyConfirmed,
  });
}
