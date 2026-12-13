"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Clock, RotateCcw, Ticket } from "lucide-react";
import type { RunStatus } from "@/lib/types";

export type CoolingOffPanelProps = {
  status: RunStatus;
  coolingOffEndsAt: string | null;
  queuePosition: number | null;
  nowServing: number | null;
  cancelling: boolean;
  onCancel: () => void;
  onReset: () => void;
};

function getPsychologicalCopy(remainingSec: number): string {
  if (remainingSec > 4.0) {
    return "Are you sure you're human?";
  }
  if (remainingSec > 2.8) {
    return "A robot would also wait.";
  }
  if (remainingSec > 1.4) {
    return "Interesting.";
  }
  return "We've notified the appropriate departments.";
}

export function CoolingOffPanel({
  status,
  coolingOffEndsAt,
  queuePosition,
  nowServing,
  cancelling,
  onCancel,
  onReset,
}: CoolingOffPanelProps) {
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!coolingOffEndsAt) {
      return 5000;
    }
    return Math.max(0, new Date(coolingOffEndsAt).getTime() - Date.now());
  });

  useEffect(() => {
    if (status !== "cooling_off") {
      return;
    }

    const computeRemaining = () => {
      if (!coolingOffEndsAt) {
        return 0;
      }
      return Math.max(0, new Date(coolingOffEndsAt).getTime() - Date.now());
    };

    setRemainingMs(computeRemaining());

    const timer = window.setInterval(() => {
      setRemainingMs(computeRemaining());
    }, 100);

    return () => window.clearInterval(timer);
  }, [coolingOffEndsAt, status]);

  const remainingSec = useMemo(() => remainingMs / 1000, [remainingMs]);

  if (status === "cancelled_robot") {
    return (
      <section
        aria-labelledby="cancelled-robot-heading"
        className="rounded-xl border border-[#EF4444] bg-[#111827] p-6"
      >
        <div className="mb-3 flex items-center gap-2.5 text-[#FCA5A5]">
          <AlertTriangle className="h-5 w-5 shrink-0 text-[#EF4444]" aria-hidden="true" />
          <h2
            id="cancelled-robot-heading"
            className="font-serif text-xl font-normal text-[#F1F5F9]"
          >
            Thank you for your honesty, toaster.
          </h2>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-[#B6C3D6]">
          Self-confession recorded under Day 5 Sleep &amp; Cancel Protocol. Your
          cooling-off sleep was cleanly cancelled, and no green checkmark serial
          was wasted on appliance traffic.
        </p>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D4A54A] px-4 py-2.5 text-sm font-semibold text-[#0B1120] transition-colors hover:bg-[#E0B660] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reapply as a Human
        </button>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="cooling-off-heading"
      className="rounded-xl border border-[#263348] bg-[#111827] p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="cooling-off-heading"
          className="font-serif text-xl font-normal tracking-[-0.01em] text-[#F1F5F9]"
        >
          Mandatory Existential Cooling-Off Period
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#263348] bg-[#1E293B] px-3 py-0.5 font-mono text-xs text-[#F59E0B]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Day 5 Sleep &amp; Cancel
        </span>
      </div>

      {queuePosition !== null && (
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#263348] bg-[#1E293B] px-3.5 py-1 font-mono text-xs text-[#38BDF8]">
          <Ticket className="h-3.5 w-3.5 text-[#D4A54A]" aria-hidden="true" />
          <span>
            Now Serving #{nowServing ?? Math.max(1, queuePosition - 1)} — You
            Are #{queuePosition}
          </span>
        </div>
      )}

      <div className="mb-5 rounded-lg bg-[#1E293B] p-4 text-center">
        <div className="font-mono text-4xl font-semibold tabular-nums tracking-tight text-[#F1F5F9]">
          {remainingSec.toFixed(1)}s
        </div>
        <p
          role="status"
          aria-live="polite"
          className="mt-2 font-serif text-lg italic text-[#D4A54A]"
        >
          {getPsychologicalCopy(remainingSec)}
        </p>
      </div>

      <button
        type="button"
        disabled={cancelling}
        onClick={onCancel}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 py-3 text-sm font-semibold text-[#FFFFFF] shadow-[0_0_16px_rgba(239,68,68,0.28)] transition-colors hover:bg-[#B91C1C] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
      >
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {cancelling
            ? "Processing Confession..."
            : "Actually, I Might Be a Robot (Cancel)"}
        </span>
      </button>
    </section>
  );
}
