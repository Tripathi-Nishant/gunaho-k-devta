import { NextResponse } from "next/server";
import { z } from "zod";
import { getWorkshopByCode, recordEvent, toPublicWorkshop } from "@/lib/store";

const constraintSchema = z.object({
  fromElfId: z.string().min(1),
  toElfId: z.string().min(1),
  action: z.enum(["add", "remove"]).optional().default("add"),
  mutual: z.boolean().optional().default(true),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const workshop = getWorkshopByCode(code);
  if (!workshop) {
    return NextResponse.json({ error: "WORKSHOP_NOT_FOUND" }, { status: 404 });
  }
  if (workshop.status !== "LOBBY") {
    return NextResponse.json({ error: "DOORS_ALREADY_LOCKED" }, { status: 409 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = constraintSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { fromElfId, toElfId, action, mutual } = parsed.data;
  if (fromElfId === toElfId) {
    return NextResponse.json({ error: "CANNOT_EXCLUDE_SELF" }, { status: 400 });
  }

  const hasFrom = workshop.elves.some((e) => e.id === fromElfId);
  const hasTo = workshop.elves.some((e) => e.id === toElfId);
  if (!hasFrom || !hasTo) {
    return NextResponse.json({ error: "ELF_NOT_FOUND" }, { status: 404 });
  }

  const pairs = mutual
    ? [
        { from: fromElfId, to: toElfId },
        { from: toElfId, to: fromElfId },
      ]
    : [{ from: fromElfId, to: toElfId }];

  if (action === "add") {
    for (const pair of pairs) {
      const exists = workshop.forbiddenEdges.some(
        (e) => e.from === pair.from && e.to === pair.to
      );
      if (!exists) {
        workshop.forbiddenEdges.push(pair);
      }
    }
  } else {
    workshop.forbiddenEdges = workshop.forbiddenEdges.filter(
      (e) => !pairs.some((p) => p.from === e.from && p.to === e.to)
    );
  }

  recordEvent(workshop, "CONSTRAINTS_UPDATED", {
    action,
    edgeCount: workshop.forbiddenEdges.length,
  });

  return NextResponse.json(toPublicWorkshop(workshop));
}
