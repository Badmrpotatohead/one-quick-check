"use client";

import React, { useState } from "react";
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Loader2,
  RotateCcw,
  Users,
  Wrench,
} from "lucide-react";

export type JudgeToolkitProps = {
  variant?: "light" | "dark";
  busyAction?: "bot" | "burst" | "reset" | null;
  burstMessage?: string | null;
  onSimulateBot: () => void | Promise<void>;
  onSummonBurst: () => void | Promise<void>;
  onReset: () => void | Promise<void>;
};

export function JudgeToolkit({
  variant = "light",
  busyAction = null,
  burstMessage = null,
  onSimulateBot,
  onSummonBurst,
  onReset,
}: JudgeToolkitProps) {
  const [open, setOpen] = useState(false);
  const [localBurstMsg, setLocalBurstMsg] = useState<string | null>(null);

  const isDark = variant === "dark";
  const effectiveBurstMsg = burstMessage ?? localBurstMsg;

  const handleSummonBurst = async () => {
    setLocalBurstMsg("Queueing 12 synthetic applicants across concurrency lanes...");
    await onSummonBurst();
    setLocalBurstMsg("12 synthetic applicants queued (Priority + Batching proof active).");
  };

  return (
    <footer
      aria-label="Judge Verification Toolkit"
      className={`w-full border-t px-4 py-3 ${
        isDark
          ? "border-[#263348] bg-[#0B1120] text-[#B6C3D6]"
          : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
      }`}
    >
      <div className="mx-auto max-w-[1280px]">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="judge-toolkit-drawer"
            onClick={() => setOpen((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isDark
                ? "border-[#263348] bg-[#111827] text-[#B6C3D6] hover:bg-[#1E293B] hover:text-[#F1F5F9] focus-visible:outline-[#38BDF8]"
                : "border-[#CBD5E1] bg-[#FFFFFF] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-[#2563EB]"
            }`}
          >
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Judge&apos;s Toolkit</span>
            {open ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {open && (
          <div
            id="judge-toolkit-drawer"
            className={`mt-3 rounded-xl border p-4 ${
              isDark
                ? "border-[#263348] bg-[#111827] text-[#F1F5F9]"
                : "border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A]"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onSimulateBot}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDark
                    ? "border-[#EF4444]/60 bg-[#7F1D1D]/40 text-[#FCA5A5] hover:bg-[#7F1D1D]/70 focus-visible:outline-[#38BDF8]"
                    : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] focus-visible:outline-[#2563EB]"
                }`}
              >
                {busyAction === "bot" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Simulate Bot Click (Day 2 Fail-Fast)</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleSummonBurst}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDark
                    ? "border-[#38BDF8]/60 bg-[#0C4A6E]/50 text-[#BAE6FD] hover:bg-[#0C4A6E]/80 focus-visible:outline-[#38BDF8]"
                    : "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE] focus-visible:outline-[#2563EB]"
                }`}
              >
                {busyAction === "burst" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Summon 12 Synthetic Applicants (Load Proof)</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => {
                  setLocalBurstMsg(null);
                  void onReset();
                }}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isDark
                    ? "border-[#263348] bg-[#1E293B] text-[#F1F5F9] hover:bg-[#263348] focus-visible:outline-[#38BDF8]"
                    : "border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#E2E8F0] focus-visible:outline-[#2563EB]"
                }`}
              >
                {busyAction === "reset" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Reset Session</span>
              </button>
            </div>

            {effectiveBurstMsg && (
              <p
                role="status"
                aria-live="polite"
                className={`mt-2.5 font-mono text-xs ${
                  isDark ? "text-[#38BDF8]" : "text-[#1D4ED8]"
                }`}
              >
                {effectiveBurstMsg}
              </p>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
