import { NonRetriableError } from "inngest";
import { getSql } from "@/db";
import { inngest } from "@/inngest/client";
import { faxPermitRequested } from "@/inngest/events";
import { pickThinkingVerb } from "@/lib/aliases";
import {
  incrementCounter,
  recordRunEvent,
  updatePrimitiveTrace,
} from "@/lib/bureau";

function extractRunIdFromFailure(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  if ("runId" in payload && typeof payload.runId === "string") {
    return payload.runId;
  }
  return null;
}

export const auditFaxMachinePermit = inngest.createFunction(
  {
    id: "audit-fax-machine-permit",
    name: "Audit Fax Machine Permit (Day 2 Subordinate Fail-Fast)",
    triggers: [faxPermitRequested],
    retries: 0,
    onFailure: async ({ event, error }) => {
      const runId = extractRunIdFromFailure(event.data.event.data);
      if (!runId) return;

      const sql = getSql();
      const quip =
        error.message ||
        "Applicant lacks 1998 Fax Machine Exemption Form 12-B (0 retries — bureau waiving under Emergency Clerk Order 9)";

      await sql`
        INSERT INTO forensic_reports (run_id, department, score, verdict_quip, failed_fast, attempt_count)
        VALUES (${runId}::uuid, 'fax-exemption', 0, ${quip}, true, 1)
        ON CONFLICT (run_id, department) DO UPDATE
        SET score = 0,
            verdict_quip = EXCLUDED.verdict_quip,
            failed_fast = true,
            attempt_count = 1
      `;

      await incrementCounter("fax_rejections", 1);

      await updatePrimitiveTrace(runId, 2, {
        state: "executed",
        note: "Subordinate Form 12-B audit failed fast with NonRetriableError (0 retries) and waived cleanly.",
        meta: { retries: 0, waivedUnderOrder: "Emergency Clerk Order 9" },
      });

      await recordRunEvent(runId, {
        dayNumber: 2,
        primitiveName: "Fail Fast",
        executionState: "executed",
        thinkingVerb: pickThinkingVerb(4),
        headline: "1998 Fax Machine Exemption Denied (0 Retries — Waived)",
        detail: quip,
      });
    },
  },
  async () => {
    throw new NonRetriableError(
      "Applicant lacks 1998 Fax Machine Exemption Form 12-B (0 retries — bureau waiving under Emergency Clerk Order 9)",
    );
  },
);
