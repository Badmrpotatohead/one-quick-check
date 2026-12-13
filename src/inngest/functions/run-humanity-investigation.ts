import { eq } from "drizzle-orm";
import { experiment } from "inngest";
import { getDb, getSql } from "@/db";
import { verificationRuns } from "@/db/schema";
import { inngest } from "@/inngest/client";
import {
  colorCheckCompleted,
  doubleCheckConfirmed,
  faxPermitRequested,
  forensicRequested,
  humanCertified,
  investigationCancelled,
  investigationRequested,
  outcomeRecorded,
  ritualCompleted,
} from "@/inngest/events";
import { legacyTuringNotary } from "@/inngest/functions/legacy-turing-notary";
import { mintGreenCheckmark } from "@/inngest/functions/mint-green-checkmark";
import { survivalScorer } from "@/inngest/functions/survival-scorer";
import { pickThinkingVerb } from "@/lib/aliases";
import {
  incrementCounter,
  recordRunEvent,
  updatePrimitiveTrace,
} from "@/lib/bureau";
import {
  buildDeterministicTribunalTurn,
  evaluateTribunalClarityScore,
  generateTribunalTurn,
  type TribunalTurnOutput,
} from "@/lib/tribunal";
import type {
  ClickTelemetry,
  ColorCheckReport,
  TribunalVariant,
} from "@/lib/types";

const TRIBUNAL_BUDGET_MS = 8000;

export const runHumanityInvestigation = inngest.createFunction(
  {
    id: "run-humanity-investigation",
    name: "Run Humanity Investigation (Core Orchestrator)",
    triggers: [investigationRequested],
    concurrency: [
      { limit: 5 },
      { key: "event.data.sessionId", limit: 1 },
    ],
    priority: {
      run: "event.data.priorityTier == 'vip-clumsy' ? 120 : 0",
    },
    cancelOn: [
      {
        event: investigationCancelled,
        match: "data.runId",
      },
    ],
  },
  async ({ event, step, group, defer }) => {
    const { runId, priorityTier, isSynthetic } = event.data;

    const intake = await step.run("checkpoint-intake", async () => {
      const db = getDb();
      const rows = await db
        .select()
        .from(verificationRuns)
        .where(eq(verificationRuns.id, runId))
        .limit(1);

      const run = rows[0];
      if (!run) {
        throw new Error(`Verification run ${runId} not found in Neon.`);
      }

      await db
        .update(verificationRuns)
        .set({
          status: "investigating",
          updatedAt: new Date(),
        })
        .where(eq(verificationRuns.id, runId));

      await incrementCounter("total_investigations", 1);

      await Promise.all([
        updatePrimitiveTrace(runId, 1, {
          state: "executed",
          note: "Durable step checkpointing initialized for investigation stages.",
        }),
        updatePrimitiveTrace(runId, 5, {
          state: "armed",
          note: "Sleep & cancelOn robot confession hook armed for cooling-off phase.",
        }),
        updatePrimitiveTrace(runId, 6, {
          state: "executed",
          note: "Global limit (5) + per-session lane (1) enforced.",
          meta: { globalLimit: 5, sessionLimit: 1 },
        }),
        updatePrimitiveTrace(runId, 10, {
          state: "executed",
          note:
            priorityTier === "vip-clumsy"
              ? "Assigned +120s VIP clumsy-human queue priority."
              : "Assigned 0s economy-suspicious priority.",
          meta: { priorityTier, boostSeconds: priorityTier === "vip-clumsy" ? 120 : 0 },
        }),
      ]);

      await recordRunEvent(runId, {
        dayNumber: 1,
        primitiveName: "Durable Steps",
        executionState: "executed",
        thinkingVerb: pickThinkingVerb(1),
        headline: `Opened Case ${run.caseNumber} (${priorityTier})`,
        detail: `Checkpointed intake for ${run.guestAlias}. Priority=${priorityTier}, Concurrency=5 global / 1 per session.`,
      });

      return {
        caseNumber: run.caseNumber,
        guestAlias: run.guestAlias,
        telemetry: run.telemetryJson,
      };
    });

    await step.sendEvent("fan-out-forensics", [
      forensicRequested.create({
        runId,
        department: "cursor-wobble",
        telemetry: intake.telemetry,
      }),
      forensicRequested.create({
        runId,
        department: "hesitation-psychometrics",
        telemetry: intake.telemetry,
      }),
      forensicRequested.create({
        runId,
        department: "tos-sincerity",
        telemetry: intake.telemetry,
      }),
      faxPermitRequested.create({
        runId,
        caseNumber: intake.caseNumber,
      }),
    ]);

    await step.invoke("invoke-legacy-notary", {
      function: legacyTuringNotary,
      data: {
        runId,
        caseNumber: intake.caseNumber,
      },
    });

    let colorCheckReport: ColorCheckReport | undefined;

    if (!isSynthetic) {
      const colorState = await step.run("check-color-grid-telemetry", async () => {
        const db = getDb();
        const rows = await db
          .select({ telemetryJson: verificationRuns.telemetryJson })
          .from(verificationRuns)
          .where(eq(verificationRuns.id, runId))
          .limit(1);

        const existing = rows[0]?.telemetryJson?.colorCheck ?? null;
        if (!existing) {
          await recordRunEvent(runId, {
            dayNumber: 4,
            primitiveName: "Wait for Event",
            executionState: "armed",
            thinkingVerb: pickThinkingVerb(3),
            headline: "Awaiting pure-red color calibration check",
            detail:
              "Paused durably on captcha/color-check.completed (10m timeout) so the tribunal can audit color perception.",
          });
        }
        return { existing };
      });

      if (colorState.existing) {
        colorCheckReport = colorState.existing;
      } else {
        const colorEvent = await step.waitForEvent("wait-for-color-check", {
          event: colorCheckCompleted,
          timeout: "10m",
          match: "data.runId",
        });

        if (colorEvent?.data?.report) {
          colorCheckReport = colorEvent.data.report;
        } else {
          const lateCheck = await step.run(
            "recheck-color-grid-after-wait",
            async () => {
              const db = getDb();
              const rows = await db
                .select({ telemetryJson: verificationRuns.telemetryJson })
                .from(verificationRuns)
                .where(eq(verificationRuns.id, runId))
                .limit(1);
              return rows[0]?.telemetryJson?.colorCheck ?? null;
            },
          );

          if (lateCheck) {
            colorCheckReport = lateCheck;
          } else {
            await step.run("mark-color-check-timed-out", async () => {
              const db = getDb();
              await db
                .update(verificationRuns)
                .set({
                  status: "timed_out",
                  updatedAt: new Date(),
                })
                .where(eq(verificationRuns.id, runId));

              await recordRunEvent(runId, {
                dayNumber: 4,
                primitiveName: "Wait for Event",
                executionState: "executed",
                thinkingVerb: pickThinkingVerb(4),
                headline: "Pure-red color calibration timed out",
                detail:
                  "10m waitForEvent elapsed without captcha/color-check.completed.",
              });
            });

            await step.sendEvent(
              "emit-color-timeout-outcome",
              outcomeRecorded.create({
                runId,
                survived: false,
                reason: "color-check-timeout",
              }),
            );
            return { runId, status: "timed_out" };
          }
        }
      }

      if (colorCheckReport) {
        const summary = colorCheckReport;
        await step.run("record-color-check-evidence", async () => {
          const detail =
            summary.wrongPicks.length > 0
              ? `Misidentified ${summary.wrongPicks.slice(0, 3).join(", ")} across ${summary.wrongAttempts} failed Verify click(s)${summary.squawkCount > 0 ? ` and triggered ${summary.squawkCount} chicken squawk(s)` : ""}.`
              : `Submitted ${Math.max(1, summary.totalVerifyClicks)} empty Verify click(s) refusing all 9 off-red swatches.`;

          await recordRunEvent(runId, {
            dayNumber: 4,
            primitiveName: "Wait for Event",
            executionState: "executed",
            thinkingVerb: pickThinkingVerb(2),
            headline: "Color calibration evidence filed with tribunal",
            detail,
          });
        });
      }
    }

    const runTribunalVariant = async (
      variant: TribunalVariant,
    ): Promise<{
      variant: TribunalVariant;
      turns: TribunalTurnOutput[];
      ruling: "PROBABLY_HUMAN" | "SUSPECTED_TOASTER";
    }> => {
      if (isSynthetic) {
        return step.run(`tribunal-synthetic-${variant}`, async () => {
          const sql = getSql();
          const db = getDb();
          const turns: TribunalTurnOutput[] = (
            [1, 2, 3, 4] as const
          ).map((turnNumber) =>
            buildDeterministicTribunalTurn({
              variant,
              turnNumber,
              telemetry: intake.telemetry,
            }),
          );

          for (const turn of turns) {
            await sql`
              INSERT INTO tribunal_messages (run_id, turn_number, speaker, speaker_label, content, used_fallback)
              VALUES (${runId}::uuid, ${turn.turnNumber}, ${turn.speaker}, ${turn.speakerLabel}, ${turn.content}, ${turn.usedFallback})
              ON CONFLICT (run_id, turn_number) DO UPDATE
              SET speaker = EXCLUDED.speaker,
                  speaker_label = EXCLUDED.speaker_label,
                  content = EXCLUDED.content,
                  used_fallback = EXCLUDED.used_fallback
            `;
          }

          const finalRuling = turns[3]?.ruling ?? "PROBABLY_HUMAN";
          await db
            .update(verificationRuns)
            .set({
              tribunalVariant: variant,
              tribunalRuling: finalRuling,
              updatedAt: new Date(),
            })
            .where(eq(verificationRuns.id, runId));

          return {
            variant,
            turns,
            ruling: finalRuling,
          };
        });
      }

      const clock = await step.run(`start-tribunal-clock-${variant}`, async () => {
        const db = getDb();
        await db
          .update(verificationRuns)
          .set({
            tribunalVariant: variant,
            updatedAt: new Date(),
          })
          .where(eq(verificationRuns.id, runId));
        return { startedAtMs: Date.now() };
      });

      const turns: TribunalTurnOutput[] = [];
      for (const turnNumber of [1, 2, 3, 4] as const) {
        const priorSnapshot = turns.map((t) => ({
          turnNumber: t.turnNumber,
          speaker: t.speaker,
          content: t.content,
        }));

        const turn = await step.run(`tribunal-turn-${turnNumber}`, async () => {
          const elapsed = Date.now() - clock.startedAtMs;
          const remainingBudgetMs = Math.max(0, TRIBUNAL_BUDGET_MS - elapsed);

          const generated = await generateTribunalTurn({
            variant,
            turnNumber,
            telemetry: intake.telemetry as ClickTelemetry,
            colorCheck: colorCheckReport,
            priorTurns: priorSnapshot,
            remainingBudgetMs,
          });

          const sql = getSql();
          await sql`
            INSERT INTO tribunal_messages (run_id, turn_number, speaker, speaker_label, content, used_fallback)
            VALUES (${runId}::uuid, ${generated.turnNumber}, ${generated.speaker}, ${generated.speakerLabel}, ${generated.content}, ${generated.usedFallback})
            ON CONFLICT (run_id, turn_number) DO UPDATE
            SET speaker = EXCLUDED.speaker,
                speaker_label = EXCLUDED.speaker_label,
                content = EXCLUDED.content,
                used_fallback = EXCLUDED.used_fallback
          `;

          if (turnNumber === 4 && generated.ruling) {
            const db = getDb();
            await db
              .update(verificationRuns)
              .set({
                tribunalRuling: generated.ruling,
                updatedAt: new Date(),
              })
              .where(eq(verificationRuns.id, runId));
          }

          await recordRunEvent(runId, {
            dayNumber: 1,
            primitiveName: "Durable Steps",
            executionState: "executed",
            thinkingVerb: pickThinkingVerb(turnNumber + 3),
            headline: `Tribunal Turn ${turnNumber}/4 (${generated.speakerLabel})`,
            detail: generated.content,
          });

          return generated;
        });

        turns.push(turn);
      }

      const finalRuling = turns[3]?.ruling ?? "PROBABLY_HUMAN";
      return {
        variant,
        turns,
        ruling: finalRuling,
      };
    };

    const tribunalExperiment = await group.experiment("tribunal-pairing", {
      variants: {
        "cynical-compliance": () => runTribunalVariant("cynical-compliance"),
        "existential-philosophy": () =>
          runTribunalVariant("existential-philosophy"),
      },
      select: experiment.weighted({
        "cynical-compliance": 50,
        "existential-philosophy": 50,
      }),
    });

    const selectedVariant: TribunalVariant =
      tribunalExperiment.variant === "existential-philosophy"
        ? "existential-philosophy"
        : "cynical-compliance";

    await step.score("score-tribunal-clarity", {
      name: "concise-structured-verdict",
      value: evaluateTribunalClarityScore(tribunalExperiment.result.turns),
    });

    defer("score-human-survival", {
      function: survivalScorer,
      data: { runId },
      experiment: tribunalExperiment.experimentRef,
    });

    await step.run("override-tribunal-advisory", async () => {
      const db = getDb();
      await db
        .update(verificationRuns)
        .set({
          tribunalOverridden: true,
          updatedAt: new Date(),
        })
        .where(eq(verificationRuns.id, runId));

      await updatePrimitiveTrace(runId, 12, {
        state: "executed",
        note: `Experiment variant "${selectedVariant}" ruled ${tribunalExperiment.result.ruling}; immediate & deferred scorers attached.`,
        meta: {
          variant: selectedVariant,
          ruling: tribunalExperiment.result.ruling,
          overridden: true,
        },
      });

      await recordRunEvent(runId, {
        dayNumber: 12,
        primitiveName: "Agent Evals",
        executionState: "executed",
        thinkingVerb: pickThinkingVerb(12),
        headline: "VERDICT OVERRULED — ADVISORY ONLY (STAFFING SHORTAGE)",
        detail: `Tribunal (${selectedVariant}) ruled ${tribunalExperiment.result.ruling}; overruled per Bureau Staffing Directive. Mandatory ritual required.`,
      });
    });

    let checkmarkSerial = "";

    if (!isSynthetic) {
      const ritualState = await step.run("mark-awaiting-ritual", async () => {
        const db = getDb();
        const existing = await db
          .select({ ritualCompletedAt: verificationRuns.ritualCompletedAt })
          .from(verificationRuns)
          .where(eq(verificationRuns.id, runId))
          .limit(1);

        const alreadyCompleted = Boolean(existing[0]?.ritualCompletedAt);
        if (!alreadyCompleted) {
          await db
            .update(verificationRuns)
            .set({
              status: "awaiting_ritual",
              updatedAt: new Date(),
            })
            .where(eq(verificationRuns.id, runId));

          await recordRunEvent(runId, {
            dayNumber: 4,
            primitiveName: "Wait for Event",
            executionState: "armed",
            thinkingVerb: pickThinkingVerb(4),
            headline: "Awaiting Triple-Login & Bartholomew Ritual",
            detail: "Paused durably on captcha/ritual.completed (10m timeout).",
          });
        }

        return { alreadyCompleted };
      });

      if (!ritualState.alreadyCompleted) {
        const ritualEvent = await step.waitForEvent("wait-for-ritual", {
          event: ritualCompleted,
          timeout: "10m",
          match: "data.runId",
        });

        if (!ritualEvent) {
          await step.run("mark-ritual-timed-out", async () => {
            const db = getDb();
            await db
              .update(verificationRuns)
              .set({
                status: "timed_out",
                updatedAt: new Date(),
              })
              .where(eq(verificationRuns.id, runId));

            await recordRunEvent(runId, {
              dayNumber: 4,
              primitiveName: "Wait for Event",
              executionState: "executed",
              thinkingVerb: pickThinkingVerb(4),
              headline: "Bureau closed for lunch (ritual timed out)",
              detail: "10m waitForEvent elapsed without captcha/ritual.completed.",
            });
          });

          await step.sendEvent(
            "emit-ritual-timeout-outcome",
            outcomeRecorded.create({
              runId,
              survived: false,
              reason: "ritual-timeout",
            }),
          );
          return { runId, status: "timed_out" };
        }
      }

      await step.run("record-ritual-cleared", async () => {
        await updatePrimitiveTrace(runId, 4, {
          state: "executed",
          note: "Cleared Bartholomew rubber-chicken ritual waitForEvent.",
        });

        await recordRunEvent(runId, {
          dayNumber: 4,
          primitiveName: "Wait for Event",
          executionState: "executed",
          thinkingVerb: pickThinkingVerb(6),
          headline: "Bartholomew ritual verified",
          detail: "Triple-Login & ceremonial squeak acknowledged; advancing to cooling-off.",
        });
      });

      await step.run("start-cooling-off", async () => {
        const db = getDb();
        const endsAt = new Date(Date.now() + 5000);
        await db
          .update(verificationRuns)
          .set({
            status: "cooling_off",
            coolingOffEndsAt: endsAt,
            updatedAt: new Date(),
          })
          .where(eq(verificationRuns.id, runId));

        await recordRunEvent(runId, {
          dayNumber: 5,
          primitiveName: "Sleep & Cancel",
          executionState: "armed",
          thinkingVerb: pickThinkingVerb(5),
          headline: "5s existential cooling-off sleep started",
          detail: "cancelOn captcha/investigation.cancelled armed during 5s sleep.",
        });
      });

      await step.sleep("existential-cooling-off", "5s");

      await step.run("complete-cooling-off", async () => {
        await updatePrimitiveTrace(runId, 5, {
          state: "executed",
          note: "Survived 5s existential cooling-off sleep (cancelOn robot confession hook remained armed).",
          meta: { duration: "5s", cancelled: false },
        });

        await recordRunEvent(runId, {
          dayNumber: 5,
          primitiveName: "Sleep & Cancel",
          executionState: "executed",
          thinkingVerb: pickThinkingVerb(7),
          headline: "Survived 5s existential cooling-off",
          detail: "Applicant resisted confessing to being a toaster.",
        });
      });

      const minted = await step.invoke("invoke-checkmark-minter", {
        function: mintGreenCheckmark,
        data: {
          runId,
          caseNumber: intake.caseNumber,
          isSynthetic: false,
        },
      });
      checkmarkSerial = minted.checkmarkSerial;

      const doubleCheckState = await step.run(
        "mark-awaiting-double-check",
        async () => {
          const db = getDb();
          const existing = await db
            .select({
              doubleCheckConfirmedAt: verificationRuns.doubleCheckConfirmedAt,
            })
            .from(verificationRuns)
            .where(eq(verificationRuns.id, runId))
            .limit(1);

          const alreadyConfirmed = Boolean(
            existing[0]?.doubleCheckConfirmedAt,
          );
          if (!alreadyConfirmed) {
            await db
              .update(verificationRuns)
              .set({
                status: "awaiting_double_check",
                updatedAt: new Date(),
              })
              .where(eq(verificationRuns.id, runId));

            await recordRunEvent(runId, {
              dayNumber: 4,
              primitiveName: "Wait for Event",
              executionState: "armed",
              thinkingVerb: pickThinkingVerb(8),
              headline: "Awaiting post-success double-check confirmation",
              detail:
                "Paused durably on captcha/double-check.confirmed (10m timeout).",
            });
          }

          return { alreadyConfirmed };
        },
      );

      if (!doubleCheckState.alreadyConfirmed) {
        const confirmEvent = await step.waitForEvent("wait-for-double-check", {
          event: doubleCheckConfirmed,
          timeout: "10m",
          match: "data.runId",
        });

        if (!confirmEvent) {
          await step.run("mark-double-check-timed-out", async () => {
            const db = getDb();
            await db
              .update(verificationRuns)
              .set({
                status: "timed_out",
                updatedAt: new Date(),
              })
              .where(eq(verificationRuns.id, runId));

            await recordRunEvent(runId, {
              dayNumber: 4,
              primitiveName: "Wait for Event",
              executionState: "executed",
              thinkingVerb: pickThinkingVerb(4),
              headline: "Double-check confirmation timed out",
              detail:
                "10m waitForEvent elapsed without captcha/double-check.confirmed.",
            });
          });

          await step.sendEvent(
            "emit-double-check-timeout-outcome",
            outcomeRecorded.create({
              runId,
              survived: false,
              reason: "double-check-timeout",
            }),
          );
          return { runId, status: "timed_out" };
        }
      }
    } else {
      await step.run("start-synthetic-cooling-off", async () => {
        const db = getDb();
        await db
          .update(verificationRuns)
          .set({
            status: "cooling_off",
            coolingOffEndsAt: new Date(Date.now() + 1000),
            updatedAt: new Date(),
          })
          .where(eq(verificationRuns.id, runId));
      });

      await step.sleep("synthetic-cooling-off", "1s");

      await step.run("complete-synthetic-cooling-off", async () => {
        await updatePrimitiveTrace(runId, 4, {
          state: "armed",
          note: "Synthetic applicant bypassed interactive human waitForEvent gates.",
        });
        await updatePrimitiveTrace(runId, 5, {
          state: "executed",
          note: "1s synthetic cooling-off sleep completed.",
          meta: { duration: "1s", synthetic: true },
        });
      });

      const minted = await step.invoke("invoke-checkmark-minter", {
        function: mintGreenCheckmark,
        data: {
          runId,
          caseNumber: intake.caseNumber,
          isSynthetic: true,
        },
      });
      checkmarkSerial = minted.checkmarkSerial;
    }

    await step.run("mark-batching", async () => {
      const db = getDb();
      await db
        .update(verificationRuns)
        .set({
          status: "batching",
          updatedAt: new Date(),
        })
        .where(eq(verificationRuns.id, runId));
    });

    await step.sendEvent("emit-certification-and-outcome", [
      humanCertified.create({
        runId,
        guestAlias: intake.guestAlias,
        checkmarkSerial,
        tribunalVariant: selectedVariant,
        isSynthetic,
      }),
      outcomeRecorded.create({
        runId,
        survived: true,
        reason: "completed-gauntlet",
      }),
    ]);

    return {
      runId,
      caseNumber: intake.caseNumber,
      checkmarkSerial,
      tribunalVariant: selectedVariant,
      status: "batching",
    };
  },
);
