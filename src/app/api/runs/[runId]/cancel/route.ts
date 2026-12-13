import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { investigationCancelled, outcomeRecorded } from "@/inngest/events";
import { pickThinkingVerb } from "@/lib/aliases";
import {
  incrementCounter,
  recordRunEvent,
  updatePrimitiveTrace,
} from "@/lib/bureau";
import { TERMINAL_STATUSES, type RunStatus } from "@/lib/types";

const uuidSchema = z.string().uuid();

const cancelBodySchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(1)
      .max(240)
      .default("Applicant voluntarily confessed to being a household toaster."),
  })
  .optional()
  .default({
    reason: "Applicant voluntarily confessed to being a household toaster.",
  });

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

  const bodyParsed = cancelBodySchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    return NextResponse.json(
      { error: "Invalid cancel payload", issues: bodyParsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = getDb();
  const rows = await db
    .select({
      id: verificationRuns.id,
      status: verificationRuns.status,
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

  if (run.status === "cancelled_robot") {
    return NextResponse.json({
      ok: true,
      runId: run.id,
      status: "cancelled_robot",
      alreadyCancelled: true,
    });
  }

  if (TERMINAL_STATUSES.has(run.status as RunStatus)) {
    return NextResponse.json(
      { error: `Run already terminal (status: ${run.status})` },
      { status: 409 },
    );
  }

  const reason = bodyParsed.data.reason;

  await db
    .update(verificationRuns)
    .set({
      status: "cancelled_robot",
      rejectionReason: reason,
      updatedAt: new Date(),
    })
    .where(eq(verificationRuns.id, run.id));

  await incrementCounter("self_confessed_robots", 1);

  await updatePrimitiveTrace(run.id, 5, {
    state: "executed",
    note: "Cancelled durably during cooling-off sleep via cancelOn robot confession.",
    meta: { cancelled: true, reason },
  });

  await recordRunEvent(run.id, {
    dayNumber: 5,
    primitiveName: "Sleep & Cancel",
    executionState: "executed",
    thinkingVerb: pickThinkingVerb(5),
    headline: "Thank you for your honesty, toaster (cancelOn triggered)",
    detail: reason,
  });

  await inngest.send([
    investigationCancelled.create({
      runId: run.id,
      reason,
    }),
    outcomeRecorded.create({
      runId: run.id,
      survived: false,
      reason: "confessed-robot",
    }),
  ]);

  return NextResponse.json({
    ok: true,
    runId: run.id,
    status: "cancelled_robot",
    alreadyCancelled: false,
  });
}
