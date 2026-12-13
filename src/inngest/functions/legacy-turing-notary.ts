import { eq } from "drizzle-orm";
import { RetryAfterError } from "inngest";
import { getDb } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { notaryRequested } from "@/inngest/events";
import { generateNotarySealId, pickThinkingVerb } from "@/lib/aliases";
import { recordRunEvent, updatePrimitiveTrace } from "@/lib/bureau";

export const legacyTuringNotary = inngest.createFunction(
  {
    id: "legacy-turing-notary",
    name: "Legacy Turing Notary (Day 3 Invoke + RetryAfterError)",
    triggers: [notaryRequested],
    retries: 4,
  },
  async ({ event, step, attempt }) => {
    const { runId, caseNumber } = event.data;

    const sealed = await step.run("stamp-notary-seal", async () => {
      const db = getDb();

      if (attempt === 0) {
        await db
          .update(verificationRuns)
          .set({
            notaryStatus: "retrying",
            notaryAttempts: 1,
            updatedAt: new Date(),
          })
          .where(eq(verificationRuns.id, runId));

        await recordRunEvent(runId, {
          dayNumber: 3,
          primitiveName: "Invoke",
          executionState: "executed",
          thinkingVerb: pickThinkingVerb(3),
          headline: "Legacy Turing Notary out of digital ink — retrying in 2s",
          detail: `Case ${caseNumber} hit attempt 1 ink outage; throwing RetryAfterError("2s").`,
        });

        throw new RetryAfterError(
          "Legacy Turing Notary stamp out of digital ink — reloading cartridge",
          "2s",
        );
      }

      const sealId = generateNotarySealId();
      const totalAttempts = attempt + 1;

      await db
        .update(verificationRuns)
        .set({
          notaryStatus: "notarized",
          notaryAttempts: totalAttempts,
          updatedAt: new Date(),
        })
        .where(eq(verificationRuns.id, runId));

      await updatePrimitiveTrace(runId, 3, {
        state: "executed",
        note: `Invoked child notary recovered after 2s RetryAfterError on attempt ${totalAttempts} (${sealId}).`,
        meta: { sealId, attempts: totalAttempts },
      });

      await recordRunEvent(runId, {
        dayNumber: 3,
        primitiveName: "Invoke",
        executionState: "executed",
        thinkingVerb: pickThinkingVerb(5),
        headline: `Notary seal ${sealId} affixed on attempt ${totalAttempts}`,
        detail: `Legacy Turing Notary recovered after 2s cartridge reload for Case ${caseNumber}.`,
      });

      return {
        sealId,
        attempts: totalAttempts,
      };
    });

    return sealed;
  },
);
