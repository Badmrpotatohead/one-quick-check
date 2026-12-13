import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { ritualCompleted } from "@/inngest/events";
import { incrementCounter } from "@/lib/bureau";

const uuidSchema = z.string().uuid();

const ritualBodySchema = z
  .object({
    method: z.enum(["keyboard", "touch", "synthetic"]).default("keyboard"),
    tripleLoginSworn: z.boolean().default(true),
  })
  .optional()
  .default({ method: "keyboard", tripleLoginSworn: true });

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

  const bodyParsed = ritualBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    return NextResponse.json(
      { error: "Invalid ritual payload", issues: bodyParsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = getDb();
  const rows = await db
    .select({
      id: verificationRuns.id,
      status: verificationRuns.status,
      ritualCompletedAt: verificationRuns.ritualCompletedAt,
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

  if (run.ritualCompletedAt) {
    return NextResponse.json({
      ok: true,
      runId: run.id,
      alreadyCompleted: true,
    });
  }

  if (run.status !== "awaiting_ritual") {
    return NextResponse.json(
      {
        error: `Run is not awaiting ritual (current status: ${run.status})`,
      },
      { status: 409 },
    );
  }

  await db
    .update(verificationRuns)
    .set({
      ritualCompletedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(verificationRuns.id, run.id));

  await incrementCounter("chickens_sacrificed", 1);

  await inngest.send(
    ritualCompleted.create({
      runId: run.id,
      method: bodyParsed.data.method,
      tripleLoginSworn: bodyParsed.data.tripleLoginSworn,
    }),
  );

  return NextResponse.json({
    ok: true,
    runId: run.id,
    alreadyCompleted: false,
  });
}
