"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Radio,
} from "lucide-react";
import {
  PRIMITIVE_CATALOG,
  type ForensicReportRecord,
  type PrimitiveProofItem,
  type RunEventRecord,
  type VerificationRunRecord,
  type VerifiedHumanRecord,
} from "@/lib/types";

export type PrimitiveProofReceiptProps = {
  trace: PrimitiveProofItem[];
  events: RunEventRecord[];
  forensics: ForensicReportRecord[];
  verifiedHuman: VerifiedHumanRecord | null;
  run: VerificationRunRecord;
};

type ViewFilter = "all" | "executed" | "armed";

type ResolvedPrimitiveRow = {
  day: number;
  slug: string;
  label: string;
  functionId: string;
  isExecuted: boolean;
  hasArmedHook: boolean;
  statusLabel: string;
  honestSummary: string;
  armedBranchNote: string | null;
  observedAt: string | null;
  metadataPills: Array<{ key: string; value: string }>;
};

function formatObservedTime(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatMetaValue(val: string | number | boolean): string {
  if (typeof val === "boolean") return val ? "true" : "false";
  return String(val);
}

export function PrimitiveProofReceipt({
  trace,
  events,
  forensics,
  verifiedHuman,
  run,
}: PrimitiveProofReceiptProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [filter, setFilter] = useState<ViewFilter>("all");

  const resolvedRows = useMemo<ResolvedPrimitiveRow[]>(() => {
    const traceByDay = new Map<number, PrimitiveProofItem>();
    for (const item of trace) {
      traceByDay.set(item.day, item);
    }

    const eventsByDay = new Map<number, RunEventRecord[]>();
    for (const ev of events) {
      const existing = eventsByDay.get(ev.dayNumber) ?? [];
      existing.push(ev);
      eventsByDay.set(ev.dayNumber, existing);
    }

    const faxReport = forensics.find((f) => f.department === "fax-exemption");
    const parallelForensicsCount = forensics.filter(
      (f) => f.department !== "fax-exemption",
    ).length;

    return PRIMITIVE_CATALOG.map((catalog) => {
      const traceItem = traceByDay.get(catalog.day);
      const dayEvents = eventsByDay.get(catalog.day) ?? [];
      const executedEvent = dayEvents.find(
        (e) => e.executionState === "executed",
      );
      const armedEvent = dayEvents.find((e) => e.executionState === "armed");

      const isExecuted =
        traceItem?.state === "executed" || Boolean(executedEvent);

      const observedAt =
        traceItem?.observedAt ??
        executedEvent?.createdAt ??
        armedEvent?.createdAt ??
        null;

      const pills: Array<{ key: string; value: string }> = [];
      if (traceItem?.meta) {
        for (const [k, v] of Object.entries(traceItem.meta)) {
          pills.push({ key: k, value: formatMetaValue(v) });
        }
      }

      const pushPillIfMissing = (key: string, value: string | null | undefined) => {
        if (!value) return;
        if (pills.some((p) => p.key === key)) return;
        pills.push({ key, value });
      };

      let honestSummary = traceItem?.note ?? catalog.defaultNote;
      let armedBranchNote: string | null = null;

      switch (catalog.day) {
        case 1:
          pushPillIfMissing("caseNumber", run.caseNumber);
          pushPillIfMissing("runStatus", run.status);
          break;
        case 2:
          if (faxReport?.failedFast) {
            pushPillIfMissing("faxExemption", "NonRetriableError (0 retries)");
          }
          if (run.telemetry.simulatedBot) {
            pushPillIfMissing("botTrap", "fired");
          } else {
            armedBranchNote =
              "Outright toaster trap (reject-simulated-bot) armed via Judge's Toolkit -> Simulate Bot Click";
          }
          break;
        case 3:
          pushPillIfMissing("notaryAttempts", String(run.notaryAttempts));
          pushPillIfMissing("notaryStatus", run.notaryStatus);
          break;
        case 4:
          pushPillIfMissing(
            "ritualWait",
            run.status === "unlocked" || run.status === "cooling_off"
              ? "resolved"
              : run.status,
          );
          break;
        case 5:
          if (run.status === "cancelled_robot") {
            honestSummary =
              "Existential cooling-off cancelled via cancelOn (captcha/investigation.cancelled).";
            pushPillIfMissing("cancelOn", "fired");
          } else if (isExecuted) {
            honestSummary =
              "5s sleep executed · cancelOn hook armed (use 'Actually, I Might Be a Robot' to fire)";
            armedBranchNote =
              "cancelOn hook armed (use 'Actually, I Might Be a Robot' during cooling-off to fire)";
            pushPillIfMissing("cancelOn", "armed (not fired)");
          } else {
            armedBranchNote =
              "5s sleep + cancelOn hook armed (use 'Actually, I Might Be a Robot' during cooling-off to fire)";
          }
          break;
        case 6:
          pushPillIfMissing("sessionLaneCap", "1");
          pushPillIfMissing("globalLaneCap", "5");
          if (!run.isSynthetic) {
            armedBranchNote =
              "A crowd of 12 synthetic applicants is summoned behind each certified visitor (one crowd per 45s) and queues through these same lanes; summon another from the Judge's Toolkit";
          }
          break;
        case 7:
          pushPillIfMissing(
            "checkmarkSerial",
            verifiedHuman?.checkmarkSerial ?? run.checkmarkSerial,
          );
          pushPillIfMissing("throttleWindow", "20 / 5s");
          break;
        case 8:
          pushPillIfMissing(
            "rageClickCount",
            String(run.telemetry.rageClickCount),
          );
          pushPillIfMissing("pointerType", run.telemetry.pointerType);
          break;
        case 9:
          pushPillIfMissing(
            "parallelDepartments",
            String(parallelForensicsCount),
          );
          break;
        case 10:
          pushPillIfMissing("priorityTier", run.priorityTier);
          if (!run.isSynthetic) {
            armedBranchNote =
              "The synthetic crowd summoned behind this run is half vip-clumsy (+120s) and half economy-suspicious, so the queue reorders by this same rule";
          }
          break;
        case 11:
          pushPillIfMissing("batchId", verifiedHuman?.batchId);
          if (verifiedHuman) {
            pushPillIfMissing("batchSize", String(verifiedHuman.batchSize));
          }
          if ((verifiedHuman?.batchSize ?? 1) === 1) {
            armedBranchNote =
              "Single-row flush executed (batchSize: 1) · the synthetic crowd summoned behind this run flushes in multi-row batches: see the Synthetic rows in the guestbook";
          }
          break;
        case 12:
          pushPillIfMissing(
            "tribunalVariant",
            verifiedHuman?.tribunalVariant ?? run.tribunalVariant,
          );
          pushPillIfMissing("tribunalRuling", run.tribunalRuling);
          if (run.status === "unlocked") {
            pushPillIfMissing("deferredOutcome", "survived: true");
          } else if (run.status === "cancelled_robot") {
            pushPillIfMissing("deferredOutcome", "survived: false");
          } else {
            armedBranchNote =
              "Deferred survivalScorer armed awaiting terminal outcome event";
          }
          break;
        default:
          break;
      }

      if (!isExecuted && !armedBranchNote) {
        armedBranchNote =
          armedEvent?.detail ??
          traceItem?.note ??
          "Armed and triggerable via Judge's Toolkit.";
      }

      return {
        day: catalog.day,
        slug: catalog.slug,
        label: catalog.label,
        functionId: traceItem?.functionId ?? catalog.functionId,
        isExecuted,
        hasArmedHook: !isExecuted || Boolean(armedBranchNote),
        statusLabel: isExecuted ? "Executed on This Run" : "Armed / Triggerable",
        honestSummary,
        armedBranchNote,
        observedAt,
        metadataPills: pills,
      };
    });
  }, [trace, events, forensics, verifiedHuman, run]);

  const executedCount = resolvedRows.filter((r) => r.isExecuted).length;
  const armedCount = resolvedRows.filter((r) => !r.isExecuted).length;
  const armedBranchCount = resolvedRows.filter((r) => r.hasArmedHook).length;

  const visibleRows = resolvedRows.filter((row) => {
    if (filter === "executed") return row.isExecuted;
    if (filter === "armed") return row.hasArmedHook;
    return true;
  });

  return (
    <section
      aria-label="Honest Judge's 12-Primitive Proof Receipt"
      className="w-full rounded-xl bg-[#0F172A] text-[#F1F5F9] border border-[#263348] overflow-hidden text-left"
    >
      {/* Collapsible Header Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="primitive-proof-receipt-body"
        className="w-full flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#111827] hover:bg-[#1E293B] transition-colors text-left focus-visible:outline-2 focus-visible:outline-[#38BDF8] focus-visible:outline-offset-[-2px]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Cpu
            className="w-5 h-5 text-[#38BDF8] shrink-0"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-[#F1F5F9]">
              Honest Judge&apos;s 12-Primitive Proof Receipt
            </h3>
            <p className="font-mono text-xs text-[#B6C3D6] tabular-nums">
              {executedCount}/12 executed on this run · {armedCount} unexecuted
              armed ({armedBranchCount} total triggerable toolkit hooks)
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#1E293B] border border-[#334155] text-[#F1F5F9]">
          {isOpen ? "Collapse Receipt" : "Inspect Proof"}
          {isOpen ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {isOpen ? (
        <div
          id="primitive-proof-receipt-body"
          className="p-4 sm:p-6 space-y-5 border-t border-[#263348]"
        >
          {/* Honest Legend + Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#263348]">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#064E3B]/70 border border-[#34D399]/50 text-[#34D399] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Executed on This Run ({executedCount})
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0C4A6E]/70 border border-[#38BDF8]/50 text-[#38BDF8] font-medium">
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                Armed / Triggerable via Judge&apos;s Toolkit ({armedBranchCount})
              </span>
            </div>

            <div
              role="group"
              aria-label="Filter primitives by execution state"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: "all", label: "All 12 Days" },
                  { id: "executed", label: `Executed (${executedCount})` },
                  { id: "armed", label: `Armed Hooks (${armedBranchCount})` },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    aria-pressed={active}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] focus-visible:outline-offset-2 ${
                      active
                        ? "bg-[#38BDF8] text-[#050810] border-[#38BDF8] font-semibold"
                        : "bg-[#1E293B] text-[#B6C3D6] border-[#334155] hover:text-[#F1F5F9]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ordered 12-Primitive Rows */}
          <ol className="space-y-3">
            {visibleRows.map((row) => {
              const timeStr = formatObservedTime(row.observedAt);
              return (
                <li
                  key={row.day}
                  className="rounded-lg bg-[#1E293B] border border-[#263348] p-3.5 sm:p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#0F172A] border border-[#334155] text-[#D4A54A] tabular-nums">
                        DAY {String(row.day).padStart(2, "0")}
                      </span>
                      <span className="font-semibold text-sm sm:text-base text-[#F1F5F9]">
                        {row.label}
                      </span>
                      <code className="font-mono text-xs text-[#94A3B8] bg-[#0F172A] px-2 py-0.5 rounded">
                        {row.functionId}
                      </code>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {row.isExecuted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#064E3B]/80 border border-[#34D399]/50 text-[#34D399]">
                          <CheckCircle2
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          Executed on This Run
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#0C4A6E]/80 border border-[#38BDF8]/50 text-[#38BDF8]">
                          <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                          Armed / Triggerable
                        </span>
                      )}

                      {timeStr ? (
                        <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                          {timeStr}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#B6C3D6] leading-relaxed">
                    {row.honestSummary}
                  </p>

                  {row.armedBranchNote && row.isExecuted ? (
                    <div className="flex items-start gap-2 rounded bg-[#0C4A6E]/35 border border-[#38BDF8]/35 px-3 py-2 text-xs text-[#BAE6FD]">
                      <Radio
                        className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="text-[#38BDF8]">Armed branch:</strong>{" "}
                        {row.armedBranchNote}
                      </span>
                    </div>
                  ) : null}

                  {row.metadataPills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {row.metadataPills.map((pill) => (
                        <span
                          key={`${row.day}-${pill.key}`}
                          className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#0F172A] border border-[#334155] text-[#B6C3D6]"
                        >
                          <span className="text-[#94A3B8]">{pill.key}:</span>{" "}
                          <span className="text-[#F1F5F9]">{pill.value}</span>
                        </span>
                      ))}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
