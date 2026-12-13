import { and, desc, eq, notInArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, getSql } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { botSimulated, clickAttempted } from "@/inngest/events";
import {
  formatTaxpayerCost,
  generateAlias,
  generateCaseNumber,
  pickThinkingVerb,
} from "@/lib/aliases";
import { recordRunEvent, updatePrimitiveTrace } from "@/lib/bureau";
import {
  createInitialPrimitiveTrace,
  type ClickTelemetry,
  type PriorityTier,
} from "@/lib/types";

const pointerPointSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  t: z.number().finite(),
});

const telemetrySchema = z.object({
  pointerType: z.enum(["mouse", "touch", "keyboard"]),
  dwellMs: z.number().finite().min(0).max(600_000),
  holdMs: z.number().finite().min(0).max(60_000),
  linearity: z.number().finite().min(0).max(1),
  wobbleScore: z.number().finite().min(0).max(10_000),
  overshootPx: z.number().finite().min(0).max(10_000),
  hesitationCount: z.number().int().min(0).max(10_000),
  moveCount: z.number().int().min(0).max(50_000),
  rageClickCount: z.number().int().min(1).max(1000).default(1),
  pathPoints: z.array(pointerPointSchema).max(250),
  checkboxCenter: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
  }),
  clickPoint: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
  }),
  simulatedBot: z.boolean().optional(),
});

const clickRequestSchema = z.object({
  sessionId: z.string().trim().min(1).max(128),
  telemetry: telemetrySchema,
  simulateBot: z.boolean().optional().default(false),
});

const TERMINAL_STATUS_LIST = [
  "unlocked",
  "rejected_bot",
  "cancelled_robot",
  "timed_out",
  "failed",
] as const;

async function findActiveSessionRun(sessionId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(verificationRuns)
    .where(
      and(
        eq(verificationRuns.sessionId, sessionId),
        eq(verificationRuns.isSynthetic, false),
        notInArray(verificationRuns.status, [...TERMINAL_STATUS_LIST]),
      ),
    )
    .orderBy(desc(verificationRuns.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = clickRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid telemetry payload", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { sessionId, simulateBot } = parsed.data;
  const telemetry: ClickTelemetry = {
    ...parsed.data.telemetry,
    simulatedBot: simulateBot || parsed.data.telemetry.simulatedBot,
  };

  const existing = await findActiveSessionRun(sessionId);

  if (existing) {
    if (existing.status === "debouncing" && !simulateBot) {
      const sql = getSql();
      const updated = await sql`
        UPDATE verification_runs
        SET
          telemetry_json = jsonb_set(
            telemetry_json,
            '{rageClickCount}',
            to_jsonb(COALESCE((telemetry_json->>'rageClickCount')::int, 1) + 1)
          ),
          updated_at = now()
        WHERE id = ${existing.id}::uuid
          AND status = 'debouncing'
        RETURNING telemetry_json
      `;

      const nextTelemetry =
        (updated[0]?.telemetry_json as ClickTelemetry | undefined) ?? {
          ...existing.telemetryJson,
          rageClickCount: (existing.telemetryJson.rageClickCount ?? 1) + 1,
        };

      await inngest.send(
        clickAttempted.create({
          runId: existing.id,
          sessionId,
          telemetry: nextTelemetry,
        }),
      );

      return NextResponse.json({
        runId: existing.id,
        caseNumber: existing.caseNumber,
        status: existing.status,
        rageClickCount: nextTelemetry.rageClickCount,
        reused: true,
      });
    }

    return NextResponse.json({
      runId: existing.id,
      caseNumber: existing.caseNumber,
      status: existing.status,
      rageClickCount: existing.telemetryJson.rageClickCount,
      reused: true,
    });
  }

  const db = getDb();
  const caseNumber = generateCaseNumber();
  const guestAlias = generateAlias();
  const taxpayerCostUsd = formatTaxpayerCost(telemetry);
  const priorityTier: PriorityTier =
    !simulateBot &&
    (telemetry.wobbleScore >= 18 || telemetry.pointerType !== "mouse")
      ? "vip-clumsy"
      : "economy-suspicious";

  const initialStatus = simulateBot ? "investigating" : "debouncing";

  try {
    const inserted = await db
      .insert(verificationRuns)
      .values({
        caseNumber,
        sessionId,
        isSynthetic: false,
        status: initialStatus,
        priorityTier,
        telemetryJson: telemetry,
        guestAlias,
        taxpayerCostUsd,
        primitiveTraceJson: createInitialPrimitiveTrace(),
      })
      .returning();

    const created = inserted[0];
    if (!created) {
      return NextResponse.json(
        { error: "Failed to create verification run" },
        { status: 500 },
      );
    }

    if (simulateBot) {
      await updatePrimitiveTrace(created.id, 8, {
        state: "armed",
        note: "Direct bot simulation bypassed 1.5s intake debounce.",
      });
      await recordRunEvent(created.id, {
        dayNumber: 2,
        primitiveName: "Fail Fast",
        executionState: "armed",
        thinkingVerb: pickThinkingVerb(2),
        headline: "Simulated Bot Click dispatched",
        detail: "Bypassing debounce straight to non-retriable toaster trap.",
      });

      await inngest.send(
        botSimulated.create({
          runId: created.id,
          sessionId,
          telemetry,
        }),
      );
    } else {
      await recordRunEvent(created.id, {
        dayNumber: 8,
        primitiveName: "Debounce",
        executionState: "armed",
        thinkingVerb: pickThinkingVerb(0),
        headline: "Click received — 1.5s debounce window active",
        detail: "Consolidating impatient clicks before formal Bureau filing.",
      });

      await inngest.send(
        clickAttempted.create({
          runId: created.id,
          sessionId,
          telemetry,
        }),
      );
    }

    return NextResponse.json(
      {
        runId: created.id,
        caseNumber: created.caseNumber,
        status: created.status,
        rageClickCount: telemetry.rageClickCount,
        reused: false,
      },
      { status: 201 },
    );
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String(err.code)
        : "";
    if (code === "23505") {
      const raced = await findActiveSessionRun(sessionId);
      if (raced) {
        return NextResponse.json({
          runId: raced.id,
          caseNumber: raced.caseNumber,
          status: raced.status,
          rageClickCount: raced.telemetryJson.rageClickCount,
          reused: true,
        });
      }
    }
    throw err;
  }
}
