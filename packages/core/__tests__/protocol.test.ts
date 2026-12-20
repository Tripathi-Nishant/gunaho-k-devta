import { describe, expect, it } from "vitest";
import {
  appendEvent,
  checkFeasibility,
  commitBid,
  commitConstraints,
  commitEntropy,
  commitParticipants,
  commitPermutation,
  commitSalt,
  computeBlindedTag,
  deriveSeed,
  generateBoxKeypair,
  generateSignKeypair,
  IllegalTransitionError,
  isValidPermutation,
  openEnvelope,
  openText,
  randomHex,
  replayRevealDayAudit,
  resolveAuctionWinner,
  sealEnvelope,
  sealText,
  shuffleAssignments,
  signConfirmation,
  startFreshSeason,
  transitionWorkshop,
  verifyEntropyCommit,
  verifyEventChain,
  verifyLedgerTicks,
  verifyTagSetAsElf,
} from "../src";
import { hexToBytes } from "@noble/hashes/utils";

describe("shuffle & feasibility", () => {
  it("completes an 8-Elf draw with 3 forbidden edges and 0 violations", () => {
    const elves = ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"];
    const forbidden = [
      { from: "e1", to: "e2" },
      { from: "e3", to: "e4" },
      { from: "e5", to: "e6" },
    ];
    expect(checkFeasibility(elves, forbidden).feasible).toBe(true);

    const res = shuffleAssignments(elves, forbidden, randomHex(32));
    expect(isValidPermutation(elves, res.mapping, forbidden)).toBe(true);
  });

  it("rejects impossible draws cleanly", () => {
    const elves = ["a", "b"];
    const forbidden = [
      { from: "a", to: "b" },
      { from: "b", to: "a" },
    ];
    expect(checkFeasibility(elves, forbidden).feasible).toBe(false);
    expect(() => shuffleAssignments(elves, forbidden, randomHex(32))).toThrow(
      /IMPOSSIBLE_DRAW/
    );
  });

  it("passes 100 random constrained draws", () => {
    const elves = ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"];
    const forbidden = [
      { from: "e1", to: "e2" },
      { from: "e2", to: "e1" },
      { from: "e4", to: "e5" },
    ];
    for (let i = 0; i < 100; i++) {
      const { mapping } = shuffleAssignments(elves, forbidden, `seed-${i}`);
      expect(isValidPermutation(elves, mapping, forbidden)).toBe(true);
    }
  });
});

describe("sealed boxes, tags, ledger ticks & Reveal Day replay", () => {
  it("seals, opens, confirms, passes 4 ticks, and catches tampered tags", () => {
    const roomKey = randomHex(32);
    const saltHex = randomHex(32);
    const saltCommit = commitSalt(saltHex);

    const elves = ["alice", "bob", "clara", "devon"].map((id) => {
      const box = generateBoxKeypair();
      const sign = generateSignKeypair();
      const entropyHex = randomHex(32);
      return {
        id,
        box,
        sign,
        entropyHex,
        entropyCommit: commitEntropy(entropyHex),
      };
    });

    for (const elf of elves) {
      expect(verifyEntropyCommit(elf.entropyHex, elf.entropyCommit)).toBe(true);
    }

    const participantsCommit = commitParticipants(
      elves.map((e) => `${e.box.publicKey}:${e.sign.publicKey}`)
    );
    const constraintsCommit = commitConstraints([]);
    const seedHex = deriveSeed(
      hexToBytes(saltHex),
      participantsCommit,
      constraintsCommit,
      elves.map((e) => ({ elfId: e.id, entropyHex: e.entropyHex }))
    );

    const shuffled = shuffleAssignments(
      elves.map((e) => e.id),
      [],
      seedHex
    );
    const permCommit = commitPermutation(shuffled.mapping, saltHex);

    const confirmations = elves.map((giver) => {
      const recipientId = shuffled.mapping[giver.id]!;
      const sealed = sealEnvelope(
        { recipientId, recipientName: recipientId, epoch: 1, nonce: randomHex(8) },
        giver.box.publicKey
      );
      const opened = openEnvelope(sealed, giver.box.secretKey);
      expect(opened.recipientId).toBe(recipientId);
      const tag = computeBlindedTag(roomKey, opened.recipientId);
      return signConfirmation(1, giver.id, tag, giver.sign.secretKey);
    });

    const e1 = appendEvent(null, "WORKSHOP_CREATED", { saltCommit });
    const e2 = appendEvent(e1, "DEALER_SHUFFLED", { permCommit });
    expect(verifyEventChain([e1, e2]).valid).toBe(true);

    const signKeys: Record<string, string> = {};
    for (const elf of elves) signKeys[elf.id] = elf.sign.publicKey;

    const audit = verifyLedgerTicks({
      epoch: 1,
      participantSignKeys: signKeys,
      envelopeCount: elves.length,
      confirmations,
      events: [e1, e2],
      participantsCommit,
      constraintsCommit,
      permutationCommit: permCommit,
    });
    expect(audit.allPassed).toBe(true);

    // Elf-side tag set verification
    expect(
      verifyTagSetAsElf(
        roomKey,
        elves.map((e) => e.id),
        confirmations.map((c) => c.tag)
      ).valid
    ).toBe(true);

    // Tamper: duplicate a tag
    const tampered = [...confirmations];
    tampered[1] = signConfirmation(
      1,
      elves[1]!.id,
      tampered[0]!.tag,
      elves[1]!.sign.secretKey
    );
    const tamperedAudit = verifyLedgerTicks({
      epoch: 1,
      participantSignKeys: signKeys,
      envelopeCount: elves.length,
      confirmations: tampered,
      events: [e1, e2],
      participantsCommit,
      constraintsCommit,
      permutationCommit: permCommit,
    });
    expect(tamperedAudit.ticks[1].passed).toBe(false);

    // Reveal Day replay audit
    const replay = replayRevealDayAudit({
      elfIds: elves.map((e) => e.id),
      forbiddenEdges: [],
      seedHex,
      saltHex,
      expectedPermutationCommit: permCommit,
    });
    expect(replay.valid).toBe(true);
  });
});

describe("state machine & Rescue Auction", () => {
  it("allows legal transitions and rejects illegal ones", () => {
    expect(transitionWorkshop("LOBBY", "DOORS_LOCKED")).toBe("DOORS_LOCKED");
    expect(transitionWorkshop("CONFIRMING", "DROPOUT_PENDING")).toBe("DROPOUT_PENDING");
    expect(transitionWorkshop("SEALED", "DROPOUT_PENDING")).toBe("DROPOUT_PENDING");
    expect(() => transitionWorkshop("LOBBY", "SEALED")).toThrow(
      IllegalTransitionError
    );

    const fresh = startFreshSeason(1);
    expect(fresh.deadEpoch).toBe(1);
    expect(fresh.next.epoch).toBe(2);
  });

  it("encrypts and decrypts Hotline messages with ephemeral X25519 keys", () => {
    const recipient = generateBoxKeypair();
    const sealed = sealText("What size sweater do you wear?", recipient.publicKey);
    expect(openText(sealed, recipient.secretKey)).toBe(
      "What size sweater do you wear?"
    );
  });

  it("resolves sealed-bid Rescue Auction with tie-break", () => {
    const n1 = "nonce-aaaa-1111";
    const n2 = "nonce-bbbb-2222";
    const winner = resolveAuctionWinner(
      [
        { elfId: "bob", bidCommit: commitBid(40, n1), amount: 40, nonce: n1 },
        { elfId: "clara", bidCommit: commitBid(65, n2), amount: 65, nonce: n2 },
      ],
      "tiebreak-seed"
    );
    expect(winner.elfId).toBe("clara");
    expect(winner.amount).toBe(65);
  });
});
