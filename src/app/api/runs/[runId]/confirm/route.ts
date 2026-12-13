import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { doubleCheckConfirmed } from "@/inngest/events";

const uuidSchema = z.string().uuid();

const confirmBodySchema = z
  .object({
    confirmed: z.boolean().default(true),
  })
  .optional()
  .default({ confirmed: true });

export async function POST(
  request: Request,
  context: { params: Promise<{ runId: string }> },
) {
  const { runId } = await context.params;
  const idCheck = uuidSchema.safeParse(runId);
  if (!idCheck.success) {
    return NextResponse.json({ error: "Invalid runId UUID" }, { status: 400 });
  }

  let rawBody: unknown = undefined;
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      rawBody = JSON.parse(text);
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const bodyParsed = confirmBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    return NextResponse.json(
      { error: "Invalid confirm payload", issues: bodyParsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = getDb();
  const rows = await db
    .select({
      id: verificationRuns.id,
      status: verificationRuns.status,
      doubleCheckConfirmedAt: verificationRuns.doubleCheckConfirmedAt,
    })
    .from(verificationRuns)
    .where(eq(verificationRuns.id, idCheck.data))
    .limit(1);

  const run = rows[0];
  if (!run) {
    return NextResponse.json(
      { error: "Verification run not found" },
      { status: 404 },
    );
  }

  if (run.doubleCheckConfirmedAt) {
    return NextResponse.json({
      ok: true,
      runId: run.id,
      alreadyConfirmed: true,
    });
  }

  if (run.status !== "awaiting_double_check") {
    return NextResponse.json(
      {
        error: `Run is not awaiting double-check confirmation (current status: ${run.status})`,
      },
      { status: 409 },
    );
  }

  await db
    .update(verificationRuns)
    .set({
      doubleCheckConfirmedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(verificationRuns.id, run.id));

  await inngest.send(
    doubleCheckConfirmed.create({
      runId: run.id,
      confirmed: bodyParsed.data.confirmed,
    }),
  );

  return NextResponse.json({
    ok: true,
    runId: run.id,
    alreadyConfirmed: false,
  });
}
