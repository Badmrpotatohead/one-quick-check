import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { tribunalMessages, verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { colorCheckCompleted } from "@/inngest/events";
import type { ColorCheckReport } from "@/lib/types";

const uuidSchema = z.string().uuid();

const colorCheckBodySchema = z
  .object({
    wrongPicks: z.array(z.string().max(80)).max(12).default([]),
    wrongAttempts: z.number().int().min(0).max(50).default(0),
    totalVerifyClicks: z.number().int().min(0).max(50).default(0),
    squawkCount: z.number().int().min(0).max(50).default(0),
    resolution: z
      .enum(["called-out-rigged-grid", "verified-empty"])
      .default("called-out-rigged-grid"),
    nudge: z.boolean().optional().default(false),
  })
  .optional()
  .default({
    wrongPicks: [],
    wrongAttempts: 0,
    totalVerifyClicks: 0,
    squawkCount: 0,
    resolution: "called-out-rigged-grid",
    nudge: false,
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

  const parsed = colorCheckBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid color check payload", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = getDb();
  const rows = await db
    .select({
      id: verificationRuns.id,
      status: verificationRuns.status,
      telemetryJson: verificationRuns.telemetryJson,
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

  const existingReport = run.telemetryJson?.colorCheck;
  if (existingReport) {
    // Safety net: if a rare timing race occurred right as waitForEvent registered,
    // allow a single nudge to re-emit the event while the tribunal has not yet started.
    if (parsed.data.nudge && run.status === "investigating") {
      const existingTurns = await db
        .select({ id: tribunalMessages.id })
        .from(tribunalMessages)
        .where(eq(tribunalMessages.runId, run.id))
        .limit(1);

      if (existingTurns.length === 0) {
        await inngest.send(
          colorCheckCompleted.create({
            runId: run.id,
            report: existingReport,
          }),
        );
      }
    }

    return NextResponse.json({
      ok: true,
      runId: run.id,
      alreadyCompleted: true,
    });
  }

  const report: ColorCheckReport = {
    wrongPicks: parsed.data.wrongPicks,
    wrongAttempts: parsed.data.wrongAttempts,
    totalVerifyClicks: parsed.data.totalVerifyClicks,
    squawkCount: parsed.data.squawkCount,
    resolution: parsed.data.resolution,
  };

  await db
    .update(verificationRuns)
    .set({
      telemetryJson: {
        ...run.telemetryJson,
        colorCheck: report,
      },
      updatedAt: new Date(),
    })
    .where(eq(verificationRuns.id, run.id));

  await inngest.send(
    colorCheckCompleted.create({
      runId: run.id,
      report,
    }),
  );

  return NextResponse.json({
    ok: true,
    runId: run.id,
    alreadyCompleted: false,
  });
}
