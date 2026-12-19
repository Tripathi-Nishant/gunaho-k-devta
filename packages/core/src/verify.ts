import { commitPermutation, type ForbiddenEdge } from "./commit";
import { verifyEventChain, type ChainedEvent } from "./events";
import { shuffleAssignments, isValidPermutation } from "./shuffle";
import { verifyConfirmationSignature, type ElfConfirmation } from "./tags";

export interface LedgerTick {
  id: "signatures" | "bijection" | "attestation" | "commitments";
  label: string;
  passed: boolean;
  detail: string;
}

export interface LedgerAuditInput {
  epoch: number;
  participantSignKeys: Record<string, string>; // elfId -> Ed25519 pk hex
  envelopeCount: number;
  confirmations: ElfConfirmation[];
  events: ChainedEvent[];
  participantsCommit: string;
  constraintsCommit: string;
  permutationCommit: string;
}

export interface LedgerAuditResult {
  allPassed: boolean;
  ticks: [LedgerTick, LedgerTick, LedgerTick, LedgerTick];
  confirmedCount: number;
  expectedCount: number;
}

export function verifyLedgerTicks(input: LedgerAuditInput): LedgerAuditResult {
  const elfIds = Object.keys(input.participantSignKeys);
  const expectedCount = elfIds.length;
  const epochConfirmations = input.confirmations.filter(
    (c) => c.epoch === input.epoch
  );

  // Tick 1: All N confirmations carry valid signatures from distinct Elves
  const seenGivers = new Set<string>();
  let allSigsValid =
    expectedCount >= 2 && epochConfirmations.length === expectedCount;
  let sigDetail = `${epochConfirmations.length} of ${expectedCount} valid signatures`;

  for (const conf of epochConfirmations) {
    if (seenGivers.has(conf.giverId)) {
      allSigsValid = false;
      sigDetail = `Duplicate confirmation from Elf ${conf.giverId}`;
      break;
    }
    const pk = input.participantSignKeys[conf.giverId];
    if (!pk) {
      allSigsValid = false;
      sigDetail = `Unknown Elf ${conf.giverId}`;
      break;
    }
    if (!verifyConfirmationSignature(conf, pk)) {
      allSigsValid = false;
      sigDetail = `Invalid signature from Elf ${conf.giverId}`;
      break;
    }
    seenGivers.add(conf.giverId);
  }

  // Tick 2: All N blinded tags are distinct (bijection: everyone receives once)
  const uniqueTags = new Set(epochConfirmations.map((c) => c.tag));
  const tagsDistinct =
    expectedCount >= 2 &&
    epochConfirmations.length === expectedCount &&
    uniqueTags.size === expectedCount;
  const bijectionDetail = tagsDistinct
    ? `${uniqueTags.size} distinct tags (bijection holds)`
    : `Duplicate or missing tags (${uniqueTags.size}/${expectedCount} unique)`;

  // Tick 3: Every Elf self-attested no self-gift and no forbidden edge
  const attested =
    expectedCount >= 2 &&
    seenGivers.size === expectedCount &&
    allSigsValid;
  const attestationDetail = attested
    ? `All ${expectedCount} Elves attested constraint compliance`
    : `${seenGivers.size} of ${expectedCount} Elves attested`;

  // Tick 4: Commitments, event hash chain, and ciphertext count are consistent
  const chainCheck = verifyEventChain(input.events);
  const commitsPresent =
    input.participantsCommit.length === 64 &&
    input.constraintsCommit.length === 64 &&
    input.permutationCommit.length === 64;
  const envelopeCountMatches = input.envelopeCount === expectedCount;
  const commitmentsOk =
    chainCheck.valid && commitsPresent && envelopeCountMatches;
  const commitDetail = !chainCheck.valid
    ? `Event hash chain broken at seq ${chainCheck.brokenAtSeq}`
    : !commitsPresent
      ? "Missing or malformed commitment hash"
      : !envelopeCountMatches
        ? `Envelope count mismatch (${input.envelopeCount}/${expectedCount})`
        : "Commitments, chain, and envelope count consistent";

  const ticks: [LedgerTick, LedgerTick, LedgerTick, LedgerTick] = [
    {
      id: "signatures",
      label: "Distinct signed confirmations",
      passed: allSigsValid,
      detail: sigDetail,
    },
    {
      id: "bijection",
      label: "Everyone receives exactly once",
      passed: tagsDistinct,
      detail: bijectionDetail,
    },
    {
      id: "attestation",
      label: "No self-gifts or forbidden edges",
      passed: attested,
      detail: attestationDetail,
    },
    {
      id: "commitments",
      label: "Commitments & event chain valid",
      passed: commitmentsOk,
      detail: commitDetail,
    },
  ];

  return {
    allPassed: ticks.every((t) => t.passed),
    ticks,
    confirmedCount: seenGivers.size,
    expectedCount,
  };
}

export interface RevealDayReplayInput {
  elfIds: string[];
  forbiddenEdges: ForbiddenEdge[];
  seedHex: string;
  saltHex: string;
  expectedPermutationCommit: string;
}

export interface RevealDayReplayResult {
  valid: boolean;
  recomputedCommit: string;
  mapping: Record<string, string>;
  attempts: number;
  method: "rejection" | "matching";
}

export function replayRevealDayAudit(
  input: RevealDayReplayInput
): RevealDayReplayResult {
  const result = shuffleAssignments(
    input.elfIds,
    input.forbiddenEdges,
    input.seedHex
  );
  const validPerm = isValidPermutation(
    input.elfIds,
    result.mapping,
    input.forbiddenEdges
  );
  const recomputedCommit = commitPermutation(result.mapping, input.saltHex);

  return {
    valid: validPerm && recomputedCommit === input.expectedPermutationCommit,
    recomputedCommit,
    mapping: result.mapping,
    attempts: result.attempts,
    method: result.method,
  };
}
