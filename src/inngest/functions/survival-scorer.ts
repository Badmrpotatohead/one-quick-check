import { createScorer } from "inngest/experimental";
import { z } from "zod";
import { inngest } from "@/inngest/client";
import { outcomeRecorded } from "@/inngest/events";

export const survivalScorer = createScorer(
  inngest,
  {
    id: "survival-scorer",
    name: "Survival Scorer (Day 12 Deferred Eval)",
    schema: z.object({
      runId: z.string(),
    }),
  },
  async ({ step }) => {
    const outcome = await step.waitForEvent("wait-for-outcome", {
      event: outcomeRecorded,
      timeout: "12m",
      match: "data.runId",
    });

    if (!outcome) {
      return null;
    }

    return {
      name: "human-survived-gate",
      value: outcome.data.survived,
    };
  },
);
