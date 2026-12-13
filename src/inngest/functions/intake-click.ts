import { eq } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { getDb } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { clickAttempted, investigationRequested } from "@/inngest/events";
import { pickThinkingVerb } from "@/lib/aliases";
import { recordRunEvent, updatePrimitiveTrace } from "@/lib/bureau";
import type { ClickTelemetry, PriorityTier } from "@/lib/types";

function extractRunIdFromFailure(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  if ("runId" in payload && typeof payload.runId === "string") {
    return payload.runId;
  }
  return null;
}

function isScriptedBotTelemetry(telemetry: ClickTelemetry): boolean {
  if (telemetry.simulatedBot === true) return true;
  return (
    telemetry.pointerType === "mouse" &&
    telemetry.moveCount > 4 &&
    telemetry.dwellMs < 120 &&
    telemetry.linearity > 0.996
  );
}

export const intakeClick = inngest.createFunction(
  {
    id: "intake-click",
    name: "Intake Click (Day 8 Debounce)",
    triggers: [clickAttempted],
    debounce: {
      key: "event.data.sessionId",
      period: "2s",
    },
    onFailure: async ({ event, error }) => {
      const runId = extractRunIdFromFailure(event.data.event.data);
      if (!runId) return;

      const reason =
        error.message ||
        "SUSPECTED TOASTER: scripted trajectory rejected with 0 retries.";
      const db = getDb();

      await db
        .update(verificationRuns)
        .set({
          status: "rejected_bot",
          rejectionReason: reason,
          updatedAt: new Date(),
        })
        .where(eq(verificationRuns.id, runId));

      await updatePrimitiveTrace(runId, 2, {
        state: "executed",
        note: "Fail-fast triggered with 0 retries on scripted cursor telemetry.",
        meta: { retries: 0, reason },
      });

      await recordRunEvent(runId, {
        dayNumber: 2,
        primitiveName: "Fail Fast",
        executionState: "executed",
        thinkingVerb: pickThinkingVerb(2),
        headline: "SUSPECTED TOASTER — 0 RETRIES",
        detail: reason,
      });
    },
  },
  async ({ event, step }) => {
    const { runId, sessionId, telemetry } = event.data;

    const intake = await step.run("record-debounce-intake", async () => {
      const db = getDb();
      const existingRows = await db
        .select({
          telemetryJson: verificationRuns.telemetryJson,
        })
        .from(verificationRuns)
        .where(eq(verificationRuns.id, runId))
        .limit(1);

      const dbTelemetry = existingRows[0]?.telemetryJson;
      const consolidatedClicks = Math.max(
        1,
        dbTelemetry?.rageClickCount ?? 1,
        telemetry.rageClickCount ?? 1,
      );

      const mergedTelemetry: ClickTelemetry = {
        ...(dbTelemetry ?? telemetry),
        ...telemetry,
        rageClickCount: consolidatedClicks,
      };

      const isBot = isScriptedBotTelemetry(mergedTelemetry);
      const priorityTier: PriorityTier =
        mergedTelemetry.wobbleScore >= 18 ||
        mergedTelemetry.pointerType !== "mouse"
          ? "vip-clumsy"
          : "economy-suspicious";

      await db
        .update(verificationRuns)
        .set({
          priorityTier,
          telemetryJson: mergedTelemetry,
          updatedAt: new Date(),
        })
        .where(eq(verificationRuns.id, runId));

      await updatePrimitiveTrace(runId, 8, {
        state: "executed",
        note: `2s debounce settled; ${consolidatedClicks} click(s) consolidated into 1 formal filing.`,
        meta: { consolidatedClicks, period: "2s", priorityTier },
      });

      await recordRunEvent(runId, {
        dayNumber: 8,
        primitiveName: "Debounce",
        executionState: "executed",
        thinkingVerb: pickThinkingVerb(8),
        headline: `${consolidatedClicks} click(s) consolidated into 1 dossier`,
        detail: `2s per-session debounce collapsed ${consolidatedClicks} input event(s) and assigned tier ${priorityTier}.`,
      });

      return {
        isBot,
        priorityTier,
        consolidatedClicks,
      };
    });

    if (intake.isBot) {
      throw new NonRetriableError(
        "SUSPECTED TOASTER: laser-straight trajectory & inhuman hesitation detected (0 retries)",
      );
    }

    await step.sendEvent(
      "dispatch-investigation",
      investigationRequested.create({
        runId,
        sessionId,
        priorityTier: intake.priorityTier,
        isSynthetic: false,
      }),
    );

    return {
      runId,
      priorityTier: intake.priorityTier,
      consolidatedClicks: intake.consolidatedClicks,
    };
  },
);
