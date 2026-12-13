"use client";

import React, { useMemo, useState } from "react";
import {
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Loader2,
  RotateCcw,
  Users,
  Zap,
} from "lucide-react";
import {
  createInitialPrimitiveTrace,
  type GlobalBureauStats,
  type RunSnapshotResponse,
} from "@/lib/types";
import { GlobalStatsBar } from "@/components/GlobalStatsBar";

export type WorkflowInspectorDrawerProps = {
  snapshot: RunSnapshotResponse | null;
  stats: GlobalBureauStats | null;
  variant?: "light" | "dark";
  busyAction?: "bot" | "burst" | "reset" | null;
  burstMessage?: string | null;
  onSimulateBot: () => void | Promise<void>;
  onSummonBurst: () => void | Promise<void>;
  onReset: () => void | Promise<void>;
};

export function WorkflowInspectorDrawer({
  snapshot,
  stats,
  variant = "light",
  busyAction = null,
  burstMessage = null,
  onSimulateBot,
  onSummonBurst,
  onReset,
}: WorkflowInspectorDrawerProps) {
  const [open, setOpen] = useState(false);

  const primitives = useMemo(() => {
    if (snapshot && snapshot.run.primitiveTrace.length > 0) {
      return snapshot.run.primitiveTrace;
    }
    return createInitialPrimitiveTrace();
  }, [snapshot]);

  const executedCount = primitives.filter((p) => p.state === "executed").length;
  const isLight = variant === "light";

  return (
    <div className="w-full">
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="workflow-inspector-panel"
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
            isLight
              ? "text-[#64748B] hover:bg-[#E2E8F0]/70 hover:text-[#0F172A]"
              : "text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F1F5F9]"
          }`}
        >
          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Inspect Workflow ({executedCount}/12 Primitives)
            {stats
              ? ` · ${stats.confirmedHumans} verified · ${stats.selfConfessedRobots} robots`
              : ""}
          </span>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {open && (
        <section
          id="workflow-inspector-panel"
          aria-label="Live Inngest 12-Primitive Workflow Inspector and Judge Controls"
          className="mt-3 mx-auto max-w-4xl rounded-xl border border-[#263348] bg-[#0B1120] p-4 sm:p-5 text-[#F1F5F9] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263348] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                Judge&apos;s Live Workflow Inspector (Inngest v4 · 12 Primitives)
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {snapshot
                  ? `Case #${snapshot.run.caseNumber} · Status: ${snapshot.run.status} · Priority: ${snapshot.run.priorityTier}`
                  : "Click the checkbox above or use the test triggers below to inspect all 12 durable primitives live."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onSimulateBot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/60 bg-[#7F1D1D]/40 px-3 py-1.5 text-xs font-semibold text-[#FECACA] hover:bg-[#7F1D1D]/70 disabled:opacity-50"
              >
                {busyAction === "bot" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bot className="h-3.5 w-3.5" />
                )}
                Simulate Bot Click (Day 2)
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onSummonBurst}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/60 bg-[#0C4A6E]/50 px-3 py-1.5 text-xs font-semibold text-[#BAE6FD] hover:bg-[#0C4A6E]/80 disabled:opacity-50"
              >
                {busyAction === "burst" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Users className="h-3.5 w-3.5" />
                )}
                Summon 12 Synthetic Applicants
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#334155] bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:bg-[#334155] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          {burstMessage && (
            <p
              role="status"
              className="rounded-lg border border-[#38BDF8]/40 bg-[#0C4A6E]/40 px-3 py-2 font-mono text-xs text-[#BAE6FD]"
            >
              {burstMessage}
            </p>
          )}

          <GlobalStatsBar stats={stats} />

          <div className="flex flex-wrap gap-1.5">
            {primitives.map((p) => {
              const cls =
                p.state === "executed"
                  ? "border-[#34D399]/60 bg-[#064E3B]/50 text-[#A7F3D0]"
                  : p.state === "armed"
                    ? "border-[#38BDF8]/60 bg-[#0C4A6E]/50 text-[#BAE6FD]"
                    : "border-[#263348] bg-[#1E293B] text-[#94A3B8]";
              return (
                <span
                  key={p.day}
                  title={p.note}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${cls}`}
                >
                  {p.state === "executed" ? (
                    <Check className="h-3 w-3" />
                  ) : p.state === "armed" ? (
                    <Zap className="h-3 w-3" />
                  ) : (
                    <Clock className="h-3 w-3 opacity-70" />
                  )}
                  D{p.day} {p.label}
                </span>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
