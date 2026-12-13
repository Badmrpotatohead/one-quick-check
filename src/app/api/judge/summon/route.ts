import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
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

export async function POST() {
  const db = getDb();
  const burstId = randomUUID().slice(0, 8);
  const tiers: PriorityTier[] = [
    "economy-suspicious",
    "vip-clumsy",
    "economy-suspicious",
    "vip-clumsy",
    "economy-suspicious",
    "vip-clumsy",
    "economy-suspicious",
    "vip-clumsy",
    "economy-suspicious",
    "vip-clumsy",
    "economy-suspicious",
    "vip-clumsy",
  ];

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
    },
    { status: 201 },
  );
}
