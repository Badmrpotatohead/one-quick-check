import { NextResponse } from "next/server";
import { z } from "zod";
import { getRunSnapshot } from "@/lib/bureau";

const uuidSchema = z.string().uuid();

export async function GET(
  request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  const parsed = uuidSchema.safeParse(runId);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid runId UUID" }, { status: 400 });
  }

  // Earlier runs of this browser, so the names it signed there stay visible.
  const ownedRunIds = (new URL(request.url).searchParams.get("mine") ?? "")
    .split(",")
    .filter((id) => uuidSchema.safeParse(id).success)
    .slice(0, 8);

  const snapshot = await getRunSnapshot(parsed.data, ownedRunIds);
  if (!snapshot) {
    return NextResponse.json(
      { error: "Verification run not found" },
      { status: 404 },
    );
  }

  return NextResponse.json(snapshot);
}
