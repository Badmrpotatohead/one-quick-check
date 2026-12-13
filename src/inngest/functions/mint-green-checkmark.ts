import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { checkmarkRequested } from "@/inngest/events";
import { generateCheckmarkSerial, pickThinkingVerb } from "@/lib/aliases";
import { recordRunEvent, updatePrimitiveTrace } from "@/lib/bureau";

export const mintGreenCheckmark = inngest.createFunction(
  {
    id: "mint-green-checkmark",
    name: "Mint Green Checkmark (Day 7 Throttling)",
    triggers: [checkmarkRequested],
    throttle: {
      limit: 20,
      period: "5s",
    },
  },
  async ({ event, step }) => {
    const { runId, caseNumber, isSynthetic } = event.data;

    const minted = await step.run("mint-throttled-checkmark", async () => {
      const checkmarkSerial = generateCheckmarkSerial();
      const db = getDb();

      await db
        .update(verificationRuns)
        .set({
          checkmarkSerial,
          updatedAt: new Date(),
        })
        .where(eq(verificationRuns.id, runId));

      await updatePrimitiveTrace(runId, 7, {
        state: "executed",
        note: `Throttled minter (20/5s) issued official serial ${checkmarkSerial}.`,
        meta: { checkmarkSerial, throttle: "20 per 5s", isSynthetic },
      });

      await recordRunEvent(runId, {
        dayNumber: 7,
        primitiveName: "Throttling",
        executionState: "executed",
        thinkingVerb: pickThinkingVerb(7),
        headline: `Minted official checkmark ${checkmarkSerial}`,
        detail: `Global minter (20 starts / 5s) stamped Case ${caseNumber} with serial ${checkmarkSerial}.`,
      });

      return { checkmarkSerial };
    });

    return minted;
  },
);
