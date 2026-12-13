import { getSql } from "@/db";
import { inngest } from "@/inngest/client";
import { forensicRequested } from "@/inngest/events";
import { pickThinkingVerb } from "@/lib/aliases";
import { recordRunEvent, updatePrimitiveTrace } from "@/lib/bureau";
import type { ClickTelemetry, ForensicDepartment } from "@/lib/types";

type DepartmentEvaluation = {
  score: number;
  verdictQuip: string;
  headline: string;
};

function evaluateDepartment(
  department: Exclude<ForensicDepartment, "fax-exemption">,
  telemetry: ClickTelemetry,
): DepartmentEvaluation {
  const wobble = telemetry.wobbleScore.toFixed(1);
  const overshoot = telemetry.overshootPx.toFixed(1);
  const dwell = Math.round(telemetry.dwellMs);
  const hold = Math.round(telemetry.holdMs);
  const rage = telemetry.rageClickCount;
  const hesitations = telemetry.hesitationCount;

  switch (department) {
    case "cursor-wobble": {
      const score = Math.min(
        99,
        Math.max(42, Math.round(55 + telemetry.wobbleScore * 1.1 + telemetry.overshootPx * 1.4)),
      );
      return {
        score,
        verdictQuip:
          telemetry.pointerType === "mouse"
            ? `Wobble index ${wobble} with +${overshoot}px panic overshoot suggests caffeine-fueled biological tendons.`
            : `Input via ${telemetry.pointerType} exhibits organic thumb drift (${wobble} wobble, +${overshoot}px overshoot).`,
        headline: `Cursor Wobble Dept scored ${score}/100`,
      };
    }
    case "hesitation-psychometrics": {
      const score = Math.min(
        98,
        Math.max(48, Math.round(60 + Math.min(35, telemetry.dwellMs / 80) + hesitations * 3)),
      );
      return {
        score,
        verdictQuip: `${dwell}ms existential dwell and ${hesitations} micro-hesitation(s) before pressing a single 16px box.`,
        headline: `Hesitation Psychometrics scored ${score}/100`,
      };
    }
    case "tos-sincerity": {
      const score = Math.max(
        11,
        Math.min(89, Math.round(32 + Math.min(30, telemetry.holdMs / 12) - rage * 4)),
      );
      return {
        score,
        verdictQuip: `${hold}ms click hold and ${rage} impatient click(s) confirm visitor skimmed 0.00% of Terms & Conditions.`,
        headline: `ToS Sincerity Bureau scored ${score}/100`,
      };
    }
  }
}

export const runForensicInspector = inngest.createFunction(
  {
    id: "run-forensic-inspector",
    name: "Run Forensic Inspector (Day 9 Fan-Out)",
    triggers: [forensicRequested],
    retries: 3,
  },
  async ({ event, step, attempt }) => {
    const { runId, department, telemetry } = event.data;

    const result = await step.run(`inspect-${department}`, async () => {
      const evaluation = evaluateDepartment(department, telemetry);
      const sql = getSql();
      const attemptCount = attempt + 1;

      await sql`
        INSERT INTO forensic_reports (run_id, department, score, verdict_quip, failed_fast, attempt_count)
        VALUES (${runId}::uuid, ${department}, ${evaluation.score}, ${evaluation.verdictQuip}, false, ${attemptCount})
        ON CONFLICT (run_id, department) DO UPDATE
        SET score = EXCLUDED.score,
            verdict_quip = EXCLUDED.verdict_quip,
            failed_fast = false,
            attempt_count = EXCLUDED.attempt_count
      `;

      await updatePrimitiveTrace(runId, 9, {
        state: "executed",
        note: "3 parallel forensic departments executed via independent fan-out workers.",
        meta: { latestDepartment: department },
      });

      await recordRunEvent(runId, {
        dayNumber: 9,
        primitiveName: "Fan-Out",
        executionState: "executed",
        thinkingVerb: pickThinkingVerb(9 + department.length),
        headline: evaluation.headline,
        detail: evaluation.verdictQuip,
      });

      return {
        department,
        score: evaluation.score,
        attemptCount,
      };
    });

    return result;
  },
);
