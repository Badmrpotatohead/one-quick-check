import { NextResponse } from "next/server";
import { z } from "zod";
import { getRunSnapshot } from "@/lib/bureau";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  const parsed = uuidSchema.safeParse(runId);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid runId UUID" }, { status: 400 });
  }

  const snapshot = await getRunSnapshot(parsed.data);
  if (!snapshot) {
    return NextResponse.json(
      { error: "Verification run not found" },
      { status: 404 },
    );
  }

  return NextResponse.json(snapshot);
}
