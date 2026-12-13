"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Landmark,
  Loader2,
  Printer,
  RotateCcw,
  ScrollText,
  Sparkles,
  Ticket,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import {
  createInitialPrimitiveTrace,
  type ForensicDepartment,
  type GlobalBureauStats,
  type PrimitiveProofItem,
  type RunSnapshotResponse,
} from "@/lib/types";
import { GlobalStatsBar } from "@/components/GlobalStatsBar";
import { CursorForensicsSvg } from "@/components/CursorForensicsSvg";
import { TribunalFeed } from "@/components/TribunalFeed";
import { TripleLoginModal } from "@/components/TripleLoginModal";
import { BartholomewAltar } from "@/components/BartholomewAltar";
import { CoolingOffPanel } from "@/components/CoolingOffPanel";
import { DoubleCheckModal } from "@/components/DoubleCheckModal";

export type BureauDashboardProps = {
  snapshot: RunSnapshotResponse;
  stats: GlobalBureauStats | null;
  muted: boolean;
  isSubmittingRitual?: boolean;
  isCancelling?: boolean;
  isConfirmingDoubleCheck?: boolean;
  onToggleMute: () => void;
  onCompleteRitual: (payload: {
    method: "keyboard" | "touch";
    tripleLoginSworn: boolean;
  }) => void;
  onCancelRobot: () => void;
  onConfirmDoubleCheck: () => void;
  onReset: () => void;
};

const PARALLEL_DEPARTMENTS: ReadonlyArray<{
  key: Exclude<ForensicDepartment, "fax-exemption">;
  title: string;
}> = [
  { key: "cursor-wobble", title: "Cursor Wobble Division" },
  { key: "hesitation-psychometrics", title: "Hesitation Psychometrics" },
  { key: "tos-sincerity", title: "ToS Sincerity Office" },
];

const BUREAU_VERBS = [
  "Filing Form 1099-CLICK...",
  "Dispatching forensic subpoenas...",
  "Consulting Legacy Turing Notary...",
  "Auditing wrist geometry...",
  "Preparing ritual compliance packet...",
] as const;

export function BureauDashboard({
  snapshot,
  stats,
  muted,
  isSubmittingRitual = false,
  isCancelling = false,
  isConfirmingDoubleCheck = false,
  onToggleMute,
  onCompleteRitual,
  onCancelRobot,
  onConfirmDoubleCheck,
  onReset,
}: BureauDashboardProps) {
  const { run, forensics, tribunal, queuePosition, nowServing } = snapshot;

  const [tripleLoginSworn, setTripleLoginSworn] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [verbIdx, setVerbIdx] = useState(0);

  // Reset ritual sub-step if a new investigation run begins
  useEffect(() => {
    setTripleLoginSworn(false);
    setSelectedDay(null);
  }, [run.id]);

  useEffect(() => {
    if (run.status !== "investigating" && run.status !== "batching") {
      return;
    }
    const id = window.setInterval(() => {
      setVerbIdx((prev) => (prev + 1) % BUREAU_VERBS.length);
    }, 550);
    return () => window.clearInterval(id);
  }, [run.status]);

  const primitives: PrimitiveProofItem[] = useMemo(() => {
    return run.primitiveTrace.length > 0
      ? run.primitiveTrace
      : createInitialPrimitiveTrace();
  }, [run.primitiveTrace]);

  const activePrimitive = useMemo(() => {
    if (selectedDay !== null) {
      return primitives.find((p) => p.day === selectedDay) ?? null;
    }
    return (
      primitives.find((p) => p.state === "running") ??
      primitives.find((p) => p.state === "executed") ??
      primitives[0] ??
      null
    );
  }, [primitives, selectedDay]);

  const forensicByDept = useMemo(() => {
    const map = new Map(forensics.map((f) => [f.department, f]));
    return map;
  }, [forensics]);

  const faxReport = forensicByDept.get("fax-exemption");

  return (
    <div className="min-h-screen w-full bg-[#0B1120] px-4 py-6 text-[#F1F5F9] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1280px] space-y-5">
        {/* Official Federal Header */}
        <header className="flex flex-col gap-4 rounded-xl border border-[#263348] bg-[#111827] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4A54A]/60 bg-[#1E293B] text-[#D4A54A]">
              <Landmark className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-normal tracking-[-0.02em] text-[#F1F5F9] sm:text-[28px]">
                Department of Cursor Affairs
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-[#D4A54A]/50 bg-[#1E293B] px-2.5 py-0.5 font-mono font-semibold text-[#D4A54A]">
                  Case #{run.caseNumber}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono font-medium ${
                    run.priorityTier === "vip-clumsy"
                      ? "bg-[#064E3B]/70 text-[#A7F3D0] ring-1 ring-[#34D399]/50"
                      : "bg-[#78350F]/50 text-[#FDE68A] ring-1 ring-[#F59E0B]/50"
                  }`}
                >
                  {run.priorityTier === "vip-clumsy"
                    ? "VIP Express — Certified Clumsy"
                    : "Economy Suspicion Lane"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {queuePosition !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#263348] bg-[#1E293B] px-3 py-1 font-mono text-xs text-[#38BDF8]">
                <Ticket className="h-3.5 w-3.5 text-[#D4A54A]" aria-hidden="true" />
                Queue #{queuePosition}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={muted}
              aria-label={muted ? "Unmute bureau sound effects" : "Mute bureau sound effects"}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#263348] bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] transition-colors hover:bg-[#263348] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              {muted ? (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Audio On</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Global Live Bureau Statistics */}
        <GlobalStatsBar stats={stats} />

        {/* Live 12-Primitive Progress Rail */}
        <section
          aria-labelledby="primitives-rail-heading"
          className="rounded-xl border border-[#263348] bg-[#111827] px-5 py-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="primitives-rail-heading"
              className="font-serif text-lg font-normal text-[#F1F5F9]"
            >
              12-Primitive Durable Execution Rail
            </h2>
            <span className="font-mono text-xs text-[#B6C3D6]">
              {
                primitives.filter(
                  (p) => p.state === "executed" || p.state === "armed",
                ).length
              }
              /12 verified or armed
            </span>
          </div>

          <div
            role="list"
            aria-label="Inngest 12 durable workflow primitives"
            className="flex flex-wrap gap-2"
          >
            {primitives.map((item) => {
              const isSelected = activePrimitive?.day === item.day;
              const pillClasses =
                item.state === "executed"
                  ? "border-[#34D399]/70 bg-[#064E3B]/50 text-[#A7F3D0]"
                  : item.state === "running"
                    ? "border-[#F59E0B] bg-[#78350F]/50 text-[#FDE68A]"
                    : item.state === "armed"
                      ? "border-[#38BDF8]/70 bg-[#0C4A6E]/50 text-[#BAE6FD]"
                      : "border-[#263348] bg-[#1E293B] text-[#B6C3D6]";

              return (
                <button
                  key={item.day}
                  type="button"
                  role="listitem"
                  onClick={() => setSelectedDay(item.day)}
                  title={`Day ${item.day}: ${item.label} (${item.state})`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] ${pillClasses} ${
                    isSelected ? "ring-2 ring-[#38BDF8]/70" : ""
                  }`}
                >
                  {item.state === "executed" ? (
                    <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                  ) : item.state === "running" ? (
                    <Loader2
                      className="h-3 w-3 shrink-0 animate-spin"
                      aria-hidden="true"
                    />
                  ) : item.state === "armed" ? (
                    <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
                  )}
                  <span className="tabular-nums">D{item.day}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {activePrimitive && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#1E293B] px-3.5 py-2 text-xs">
              <span className="text-[#F1F5F9]">
                <span className="font-mono font-semibold text-[#D4A54A]">
                  Day {activePrimitive.day} · {activePrimitive.label}:
                </span>{" "}
                <span className="text-[#B6C3D6]">{activePrimitive.note}</span>
              </span>
              <span className="font-mono text-[11px] uppercase text-[#94A3B8]">
                {activePrimitive.functionId} · {activePrimitive.state}
              </span>
            </div>
          )}
        </section>

        {/* Main Responsive Two-Column Dossier Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Column: Cursor Forensics + Fan-Out + Fax Fail-Fast + Notary */}
          <div className="space-y-5 lg:col-span-5">
            <CursorForensicsSvg
              telemetry={run.telemetry}
              taxpayerCostUsd={run.taxpayerCostUsd}
            />

            {/* 3 Parallel Fanned-Out Forensic Cards */}
            <div
              aria-label="Parallel Forensic Divisions"
              className="grid grid-cols-1 gap-3"
            >
              {PARALLEL_DEPARTMENTS.map((dept) => {
                const report = forensicByDept.get(dept.key);
                return (
                  <article
                    key={dept.key}
                    className="rounded-xl border border-[#263348] bg-[#111827] px-4 py-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-lg font-normal text-[#F1F5F9]">
                        {dept.title}
                      </h3>
                      {report ? (
                        <span className="rounded-full bg-[#1E293B] px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#34D399]">
                          {report.score}/100
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#1E293B] px-2.5 py-0.5 font-mono text-xs text-[#F59E0B]">
                          <Loader2
                            className="h-3 w-3 animate-spin"
                            aria-hidden="true"
                          />
                          Auditing
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#B6C3D6]">
                      {report
                        ? report.verdictQuip
                        : "Dispatched via Day 9 parallel fan-out; awaiting regional examiner signature."}
                    </p>
                  </article>
                );
              })}
            </div>

            {/* Subordinate Fax Machine Fail-Fast Card */}
            <article className="rounded-xl border border-[#263348] bg-[#111827] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-serif text-lg font-normal text-[#F1F5F9]">
                  <Printer className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
                  Fax Machine Permit Audit
                </h3>
                <span className="rounded-full border border-[#EF4444]/60 bg-[#7F1D1D]/40 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#FCA5A5]">
                  0 retries — waived
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#B6C3D6]">
                {faxReport
                  ? faxReport.verdictQuip
                  : "Day 2 Fail-Fast: Applicant lacks an active municipal fax permit. NonRetriableError immediately waived without blocking investigation."}
              </p>
            </article>

            {/* Legacy Turing Notary Status Card */}
            <article className="rounded-xl border border-[#263348] bg-[#111827] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-serif text-lg font-normal text-[#F1F5F9]">
                  <ScrollText
                    className="h-4 w-4 text-[#D4A54A]"
                    aria-hidden="true"
                  />
                  Legacy Turing Notary
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                    run.notaryStatus === "notarized"
                      ? "bg-[#064E3B]/60 text-[#A7F3D0]"
                      : run.notaryStatus === "retrying"
                        ? "bg-[#78350F]/60 text-[#FDE68A]"
                        : "bg-[#1E293B] text-[#B6C3D6]"
                  }`}
                >
                  {run.notaryStatus === "notarized"
                    ? `Notarized on Attempt ${Math.max(2, run.notaryAttempts)}`
                    : run.notaryStatus === "retrying"
                      ? "Retrying (2s)"
                      : "Queued"}
                </span>
              </div>

              <div className="mt-2.5 space-y-1.5 text-xs">
                {run.notaryStatus === "pending" && (
                  <p className="text-[#B6C3D6]">
                    Awaiting Day 3 isolated child invocation to carbon-stamp
                    affidavit.
                  </p>
                )}

                {run.notaryStatus === "retrying" && (
                  <p className="flex items-center gap-2 font-mono text-[#FDE68A]">
                    <Loader2
                      className="h-3.5 w-3.5 shrink-0 animate-spin text-[#F59E0B]"
                      aria-hidden="true"
                    />
                    Attempt 1 failed: Out of digital ink — retrying in 2s
                  </p>
                )}

                {run.notaryStatus === "notarized" && (
                  <>
                    <p className="font-mono text-[#94A3B8] line-through">
                      Attempt 1 failed: Out of digital ink — retrying in 2s
                    </p>
                    <p className="flex items-center gap-1.5 font-mono font-semibold text-[#34D399]">
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Notarized on Attempt {Math.max(2, run.notaryAttempts)}
                    </p>
                  </>
                )}
              </div>
            </article>
          </div>

          {/* Right Column: Tribunal Feed + Active Interactive Stage */}
          <div className="space-y-5 lg:col-span-7">
            <TribunalFeed
              variant={run.tribunalVariant}
              messages={tribunal}
              ruling={run.tribunalRuling}
              tribunalOverridden={run.tribunalOverridden}
              isDeliberating={
                run.status === "investigating" && !run.tribunalOverridden
              }
              muted={muted}
            />

            {run.status === "investigating" && (
              <section
                aria-label="Investigation in progress"
                className="rounded-xl border border-[#263348] bg-[#111827] p-5"
              >
                <div className="flex items-center gap-3">
                  <Loader2
                    className="h-5 w-5 shrink-0 animate-spin text-[#38BDF8]"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-serif text-xl font-normal text-[#F1F5F9]">
                      Preparing Mandatory Compliance Stage
                    </h2>
                    <p className="mt-1 font-mono text-xs text-[#B6C3D6]">
                      {BUREAU_VERBS[verbIdx]}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {run.status === "awaiting_ritual" &&
              (!tripleLoginSworn ? (
                <TripleLoginModal onProceed={() => setTripleLoginSworn(true)} />
              ) : (
                <BartholomewAltar
                  submitting={isSubmittingRitual}
                  muted={muted}
                  onComplete={(method) =>
                    onCompleteRitual({ method, tripleLoginSworn: true })
                  }
                />
              ))}

            {(run.status === "cooling_off" ||
              run.status === "cancelled_robot") && (
              <CoolingOffPanel
                status={run.status}
                coolingOffEndsAt={run.coolingOffEndsAt}
                queuePosition={queuePosition}
                nowServing={nowServing}
                cancelling={isCancelling}
                onCancel={onCancelRobot}
                onReset={onReset}
              />
            )}

            {run.status === "awaiting_double_check" && (
              <DoubleCheckModal
                confirming={isConfirmingDoubleCheck}
                onConfirm={onConfirmDoubleCheck}
              />
            )}

            {run.status === "batching" && (
              <section
                aria-label="Batching human certification"
                className="rounded-xl border border-[#34D399]/60 bg-[#111827] p-5"
              >
                <div className="flex items-center gap-3">
                  <Sparkles
                    className="h-5 w-5 shrink-0 text-[#34D399]"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-serif text-xl font-normal text-[#F1F5F9]">
                      Minting Certified Checkmark Serial
                    </h2>
                    <p className="mt-1 font-mono text-xs text-[#B6C3D6]">
                      Day 7 Throttled Minting &amp; Day 11 Batch Ledger flush
                      underway...
                    </p>
                  </div>
                </div>
              </section>
            )}

            {(run.status === "timed_out" || run.status === "failed") && (
              <section
                aria-label="Bureau session closed"
                className="rounded-xl border border-[#F59E0B] bg-[#111827] p-6"
              >
                <div className="mb-3 flex items-center gap-2.5">
                  <AlertCircle
                    className="h-5 w-5 shrink-0 text-[#F59E0B]"
                    aria-hidden="true"
                  />
                  <h2 className="font-serif text-xl font-normal text-[#F1F5F9]">
                    {run.status === "timed_out"
                      ? "Bureau went on lunch break"
                      : "Bureau Filing Interrupted"}
                  </h2>
                </div>
                <p className="mb-4 text-sm leading-relaxed text-[#B6C3D6]">
                  {run.rejectionReason ??
                    "The compliance window expired while examiners stepped out for lukewarm coffee."}
                </p>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D4A54A] px-4 py-2.5 text-sm font-semibold text-[#0B1120] transition-colors hover:bg-[#E0B660] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reopen Case
                </button>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
