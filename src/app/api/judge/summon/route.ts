import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { investigationRequested } from "@/inngest/events";
import {
  formatTaxpayerCost,
  generateAlias,
  generateCaseNumber,
} from "@/lib/aliases";
import {
  createInitialPrimitiveTrace,
  type ClickTelemetry,
  type PriorityTier,
} from "@/lib/types";

function buildSyntheticTelemetry(
  tier: PriorityTier,
  index: number,
): ClickTelemetry {
  const isVip = tier === "vip-clumsy";
  const wobbleScore = isVip ? 26 + index * 2.4 : 6.5 + index * 0.7;
  const overshootPx = isVip ? 9.4 + index * 1.1 : 1.8 + index * 0.3;
  const dwellMs = isVip ? 1420 + index * 95 : 540 + index * 45;

  return {
    pointerType: isVip ? "mouse" : "keyboard",
    dwellMs,
    holdMs: isVip ? 145 : 75,
    linearity: isVip ? 0.78 : 0.94,
    wobbleScore,
    overshootPx,
    hesitationCount: isVip ? 3 : 1,
    moveCount: isVip ? 28 : 8,
    rageClickCount: 1,
    pathPoints: [
      { x: 110, y: 180, t: 0 },
      { x: 175, y: isVip ? 148 : 172, t: 180 },
      { x: 240, y: 165, t: dwellMs },
    ],
    checkboxCenter: { x: 240, y: 165 },
    clickPoint: { x: 242, y: 166 },
    simulatedBot: false,
  };
}

// One crowd at a time. A visitor's own run summons a crowd automatically, so on
// a busy day this cooldown is what keeps the synthetic load flat no matter how
// many people are watching. The manual button gets a shorter one against mashing.
const AUTO_COOLDOWN_MS = 45_000;
const MANUAL_COOLDOWN_MS = 8_000;

// The automatic crowd is one full batch and no more. The Inngest account runs
// 5 steps at a time across everything, so a crowd of 12 behind every visitor
// held those slots for about 35 seconds and slowed the next real visitor.
const AUTO_CROWD_SIZE = 5;
const MANUAL_CROWD_SIZE = 12;

export async function POST(request: Request) {
  const db = getDb();

  const body = (await request.json().catch(() => null)) as {
    auto?: unknown;
  } | null;
  const isAuto = body?.auto === true;
  const cooldownMs = isAuto ? AUTO_COOLDOWN_MS : MANUAL_COOLDOWN_MS;

  const lastCrowd = await db
    .select({ createdAt: verificationRuns.createdAt })
    .from(verificationRuns)
    .where(eq(verificationRuns.isSynthetic, true))
    .orderBy(desc(verificationRuns.createdAt))
    .limit(1);

  const lastCrowdAt = lastCrowd[0]?.createdAt?.getTime() ?? 0;
  const sinceLastMs = Date.now() - lastCrowdAt;
  if (sinceLastMs < cooldownMs) {
    return NextResponse.json({
      runIds: [],
      count: 0,
      skipped: true,
      retryInSeconds: Math.max(1, Math.ceil((cooldownMs - sinceLastMs) / 1000)),
    });
  }
  const burstId = randomUUID().slice(0, 8);
  const crowdSize = isAuto ? AUTO_CROWD_SIZE : MANUAL_CROWD_SIZE;
  const tiers: PriorityTier[] = Array.from({ length: crowdSize }, (_, idx) =>
    idx % 2 === 0 ? "economy-suspicious" : "vip-clumsy",
  );

  const rowsToInsert = tiers.map((tier, idx) => {
    const telemetry = buildSyntheticTelemetry(tier, idx);
    return {
      caseNumber: generateCaseNumber(),
      sessionId: `synthetic-${burstId}-${idx}`,
      isSynthetic: true,
      status: "investigating",
      priorityTier: tier,
      telemetryJson: telemetry,
      guestAlias: generateAlias(idx + 3),
      taxpayerCostUsd: formatTaxpayerCost(telemetry),
      primitiveTraceJson: createInitialPrimitiveTrace(),
    };
  });

  const inserted = await db
    .insert(verificationRuns)
    .values(rowsToInsert)
    .returning({
      id: verificationRuns.id,
      sessionId: verificationRuns.sessionId,
      priorityTier: verificationRuns.priorityTier,
    });

  const events = inserted.map((row) =>
    investigationRequested.create({
      runId: row.id,
      sessionId: row.sessionId,
      priorityTier: row.priorityTier as PriorityTier,
      isSynthetic: true,
    }),
  );

  await inngest.send(events);

  return NextResponse.json(
    {
      runIds: inserted.map((r) => r.id),
      count: inserted.length,
      skipped: false,
    },
    { status: 201 },
  );
}
