import { NextResponse } from "next/server";
import {
  commitPermutation,
  deriveSeed,
  randomHex,
  sealEnvelope,
  shuffleAssignments,
  transitionWorkshop,
} from "@santa/core";
import { hexToBytes } from "@noble/hashes/utils";
import { verifyElfAuth } from "@/lib/auth";
import {
  getWorkshopByCode,
  recordEvent,
  saveWorkshop,
  toPublicWorkshop,
} from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  const rawBody = await request.text();
  const auth = verifyElfAuth(request, workshop, rawBody, {
    requireHeadElf: true,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (workshop.status !== "SEEDING") {
    return NextResponse.json({ error: "NOT_READY_TO_DEAL" }, { status: 409 });
  }

  const activeElves = workshop.elves.filter((e) => e.status === "ACTIVE");
  const missingEntropy = activeElves.filter((e) => !e.entropyReveal);
  if (missingEntropy.length > 0) {
    return NextResponse.json(
      { error: "ENTROPY_INCOMPLETE", missingCount: missingEntropy.length },
      { status: 400 }
    );
  }

  const seedHex = deriveSeed(
    hexToBytes(workshop.salt),
    workshop.participantsCommitment ?? "",
    workshop.constraintsCommitment ?? "",
    activeElves.map((e) => ({
      elfId: e.id,
      entropyHex: e.entropyReveal!,
    }))
  );

  let shuffled;
  try {
    shuffled = shuffleAssignments(
      activeElves.map((e) => e.id),
      workshop.forbiddenEdges,
      seedHex
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "IMPOSSIBLE_DRAW" },
      { status: 422 }
    );
  }

  const permutationCommitment = commitPermutation(
    shuffled.mapping,
    workshop.salt
  );

  // Immediately encrypt each assignment to its giver's X25519 public key
  const elfMap = new Map(activeElves.map((e) => [e.id, e]));
  const envelopes: Record<string, ReturnType<typeof sealEnvelope>> = {};
  for (const giver of activeElves) {
    const recipientId = shuffled.mapping[giver.id]!;
    const recipient = elfMap.get(recipientId)!;
    envelopes[giver.id] = sealEnvelope(
      {
        recipientId: recipient.id,
        recipientName: recipient.displayName,
        epoch: workshop.currentEpoch,
        nonce: randomHex(16),
      },
      giver.boxPk
    );
  }

  // Plaintext mapping goes out of scope immediately after sealing
  workshop.seasons.push({
    id: crypto.randomUUID(),
    number: workshop.currentEpoch,
    status: "LIVE",
    seedHex,
    permutationCommitment,
    attempts: shuffled.attempts,
    revealUnlockAt: null,
    envelopes,
    confirmations: [],
    createdAt: new Date().toISOString(),
  });

  workshop.status = transitionWorkshop(workshop.status, "SHUFFLED");
  workshop.status = transitionWorkshop(workshop.status, "CONFIRMING");

  recordEvent(workshop, "DEALER_SHUFFLED", {
    season: workshop.currentEpoch,
    attempts: shuffled.attempts,
    method: shuffled.method,
    permutationCommitment,
    envelopeCount: activeElves.length,
  });
  await saveWorkshop(workshop);

  return NextResponse.json({
    attempts: shuffled.attempts,
    method: shuffled.method,
    permutationCommitment,
    workshop: toPublicWorkshop(workshop),
  });
}
