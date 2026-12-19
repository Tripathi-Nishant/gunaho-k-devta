import { NextResponse } from "next/server";
import { verifyLedgerTicks } from "@santa/core";
import { getWorkshopByCode } from "@/lib/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }

  const season = workshop.seasons.find((s) => s.number === workshop.currentEpoch);
  const activeElves = workshop.elves.filter((e) => e.status === "ACTIVE");
  const participantSignKeys: Record<string, string> = {};
  for (const elf of activeElves) {
    participantSignKeys[elf.id] = elf.signPk;
  }

  const audit = verifyLedgerTicks({
    epoch: workshop.currentEpoch,
    participantSignKeys,
    envelopeCount: season ? Object.keys(season.envelopes).length : 0,
    confirmations: season ? season.confirmations : [],
    events: workshop.events,
    participantsCommit: workshop.participantsCommitment ?? "",
    constraintsCommit: workshop.constraintsCommitment ?? "",
    permutationCommit: season?.permutationCommitment ?? "",
  });

  return NextResponse.json({
    code: workshop.code,
    name: workshop.name,
    status: workshop.status,
    epoch: workshop.currentEpoch,
    saltCommitment: workshop.saltCommitment,
    participantsCommitment: workshop.participantsCommitment,
    constraintsCommitment: workshop.constraintsCommitment,
    permutationCommitment: season?.permutationCommitment ?? null,
    attempts: season?.attempts ?? null,
    audit,
    events: workshop.events,
    // Public blinded tags only — NEVER pairings before Reveal Day
    tags: season ? season.confirmations.map((c) => c.tag) : [],
  });
}
