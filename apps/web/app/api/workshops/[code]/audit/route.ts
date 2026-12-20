import { NextResponse } from "next/server";
import { replayRevealDayAudit } from "@santa/core";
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

  if (workshop.status !== "REVEAL_DAY" && workshop.status !== "ARCHIVED") {
    return NextResponse.json(
      { error: "AUDIT_LOCKED_UNTIL_REVEAL_DAY" },
      { status: 403 }
    );
  }

  const season = workshop.seasons.find((s) => s.number === workshop.currentEpoch);
  if (!season || !season.seedHex || !season.permutationCommitment) {
    return NextResponse.json({ error: "SEASON_NOT_AUDITABLE" }, { status: 409 });
  }

  const activeElves = workshop.elves.filter((e) => e.status === "ACTIVE");
  const replay = replayRevealDayAudit({
    elfIds: activeElves.map((e) => e.id),
    forbiddenEdges: workshop.forbiddenEdges,
    seedHex: season.seedHex,
    saltHex: workshop.salt,
    expectedPermutationCommit: season.permutationCommitment,
  });

  const nameById = new Map(activeElves.map((e) => [e.id, e.displayName]));
  const pairings = Object.entries(replay.mapping).map(([giverId, recId]) => ({
    giver: nameById.get(giverId) ?? giverId,
    receiver: nameById.get(recId) ?? recId,
  }));

  // Build receiver -> actual Santa map to score Guess Your Santa
  const actualSantaByRecipient: Record<string, string> = {};
  for (const [giverId, recId] of Object.entries(replay.mapping)) {
    actualSantaByRecipient[recId] = giverId;
  }

  const guessScores = Object.entries(workshop.guesses).map(
    ([elfId, guessedSantaId]) => {
      const actualSantaId = actualSantaByRecipient[elfId];
      const correct = actualSantaId === guessedSantaId;
      return {
        elfName: nameById.get(elfId) ?? elfId,
        guessedSantaName: nameById.get(guessedSantaId) ?? guessedSantaId,
        actualSantaName: actualSantaId
          ? (nameById.get(actualSantaId) ?? actualSantaId)
          : "Unknown",
        correct,
        points: correct ? 100 : 0,
      };
    }
  );

  return NextResponse.json({
    code: workshop.code,
    season: season.number,
    saltHex: workshop.salt,
    seedHex: season.seedHex,
    expectedPermutationCommitment: season.permutationCommitment,
    recomputedCommit: replay.recomputedCommit,
    valid: replay.valid,
    attempts: replay.attempts,
    method: replay.method,
    pairings,
    guessScores,
  });
}
