import { eq } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { getDb } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { botSimulated } from "@/inngest/events";
import { pickThinkingVerb } from "@/lib/aliases";
import { recordRunEvent, updatePrimitiveTrace } from "@/lib/bureau";

function extractRunIdFromFailure(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  if ("runId" in payload && typeof payload.runId === "string") {
    return payload.runId;
  }
  return null;
}

export const rejectSimulatedBot = inngest.createFunction(
  {
    id: "reject-simulated-bot",
    name: "Reject Simulated Bot (Day 2 Direct Fail-Fast)",
    triggers: [botSimulated],
    retries: 0,
    onFailure: async ({ event, error }) => {
      const runId = extractRunIdFromFailure(event.data.event.data);
      if (!runId) return;

      const reason =
        error.message ||
        "SUSPECTED TOASTER: 0.00ms hesitation & laser-straight trajectory (0 retries)";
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
        note: "Direct bot trap threw NonRetriableError with 0 retries.",
        meta: { retries: 0, trap: "simulated-bot" },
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
  async () => {
    throw new NonRetriableError(
      "SUSPECTED TOASTER: 0.00ms hesitation & laser-straight trajectory (0 retries)",
    );
  },
);
