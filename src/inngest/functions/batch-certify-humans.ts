import { eq } from "drizzle-orm";
import { getDb, getSql } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import { humanCertified } from "@/inngest/events";
import { generateBatchId, pickThinkingVerb } from "@/lib/aliases";
import {
  recordBatchCounters,
  recordRunEvent,
  updatePrimitiveTrace,
} from "@/lib/bureau";

export const batchCertifyHumans = inngest.createFunction(
  {
    id: "batch-certify-humans",
    name: "Batch Certify Humans (Day 11 Batching)",
    triggers: [humanCertified],
    batchEvents: {
      maxSize: 10,
      timeout: "3s",
    },
  },
  async ({ events, step }) => {
    const result = await step.run("flush-verified-humans-batch", async () => {
      const batchId = generateBatchId();
      const batchSize = events.length;
      const sql = getSql();
      const db = getDb();
      let insertedCount = 0;

      for (const evt of events) {
        const {
          runId,
          guestAlias,
          checkmarkSerial,
          tribunalVariant,
          isSynthetic,
        } = evt.data;

        const inserted = await sql`
          INSERT INTO verified_humans (
            run_id,
            is_synthetic,
            guest_alias,
            checkmark_serial,
            batch_id,
            batch_size,
            tribunal_variant
          )
          VALUES (
            ${runId}::uuid,
            ${isSynthetic},
            ${guestAlias},
            ${checkmarkSerial},
            ${batchId},
            ${batchSize},
            ${tribunalVariant}
          )
          ON CONFLICT (run_id) DO NOTHING
          RETURNING id
        `;

        if (inserted.length > 0) {
          insertedCount += 1;
        }

        await updatePrimitiveTrace(runId, 11, {
          state: "executed",
          note: `Flushed in ${batchId} (${batchSize} row${batchSize === 1 ? "" : "s"} in batch).`,
          meta: { batchId, batchSize },
        });

        await db
          .update(verificationRuns)
          .set({
            status: "unlocked",
            updatedAt: new Date(),
          })
          .where(eq(verificationRuns.id, runId));

        await recordRunEvent(runId, {
          dayNumber: 11,
          primitiveName: "Batching",
          executionState: "executed",
          thinkingVerb: pickThinkingVerb(11),
          headline: `Certified in ${batchId} (batchSize=${batchSize})`,
          detail: `Recorded ${guestAlias} (${checkmarkSerial}) into verified_humans ledger and unlocked 1997 GeoCities shrine.`,
        });
      }

      if (insertedCount > 0) {
        await recordBatchCounters(insertedCount, batchSize);
      }

      return {
        batchId,
        batchSize,
        insertedCount,
      };
    });

    return result;
  },
);
