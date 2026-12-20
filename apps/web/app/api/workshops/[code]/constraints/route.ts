import { NextResponse } from "next/server";
import { z } from "zod";
import { checkFeasibility } from "@santa/core";
import { verifyElfAuth } from "@/lib/auth";
import {
  getWorkshopByCode,
  recordEvent,
  saveWorkshop,
  toPublicWorkshop,
} from "@/lib/store";

const constraintsSchema = z.object({
  edges: z
    .array(
      z.object({
        from: z.string().min(1),
        to: z.string().min(1),
      })
    )
    .max(200),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = await getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }
  if (workshop.status !== "LOBBY") {
    return NextResponse.json({ error: "DOORS_ALREADY_LOCKED" }, { status: 409 });
  }

  const rawBody = await request.text();
  const auth = verifyElfAuth(request, workshop, rawBody, {
    requireHeadElf: true,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = constraintsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const validElfIds = new Set(workshop.elves.map((e) => e.id));
  const seen = new Set<string>();
  const cleaned: Array<{ from: string; to: string }> = [];
  for (const e of parsed.data.edges) {
    if (e.from === e.to) continue;
    if (!validElfIds.has(e.from) || !validElfIds.has(e.to)) continue;
    const key = `${e.from}->${e.to}`;
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push({ from: e.from, to: e.to });
    }
  }

  workshop.forbiddenEdges = cleaned;
  recordEvent(workshop, "CONSTRAINTS_UPDATED", {
    edgeCount: cleaned.length,
  });
  await saveWorkshop(workshop);

  const activeIds = workshop.elves
    .filter((e) => e.status === "ACTIVE")
    .map((e) => e.id);
  const feasibility =
    activeIds.length >= 2
      ? checkFeasibility(activeIds, cleaned)
      : { feasible: true, maxMatching: activeIds.length, unmatchedElves: [] };

  return NextResponse.json({
    workshop: toPublicWorkshop(workshop),
    feasibility,
  });
}
