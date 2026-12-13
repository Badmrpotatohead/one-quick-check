"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertOctagon, Check, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import type { ClickTelemetry, PointerMode, RunStatus } from "@/lib/types";
import { createTelemetryTracker } from "@/lib/telemetry";
import { playStampThud } from "@/lib/sound";

export type InnocentGateProps = {
  status: RunStatus | "idle";
  rageClickCount: number;
  rejectionReason: string | null;
  muted: boolean;
  onVerifyAttempt: (telemetry: ClickTelemetry) => void;
  onReset: () => void;
};

const THINKING_VERBS = [
  "Conjugulating wrist geometry...",
  "Measuring hesitation entropy...",
  "Consolidating pointer cadence...",
  "Auditing click sincerity...",
  "Sampling biological micro-tremor...",
] as const;

export function InnocentGate({
  status,
  rageClickCount,
  rejectionReason,
  muted,
  onVerifyAttempt,
  onReset,
}: InnocentGateProps) {
  const trackerRef = useRef(createTelemetryTracker());
  const checkboxRef = useRef<HTMLButtonElement | null>(null);
  const lastInputModeRef = useRef<PointerMode>("mouse");
  const stampedRef = useRef(false);

  const [verbIndex, setVerbIndex] = useState(0);
  const [localClickBurst, setLocalClickBurst] = useState(0);

  const isDebouncing = status === "debouncing";
  const isRejected = status === "rejected_bot";
  const isVerified =
    status === "investigating" ||
    status === "awaiting_ritual" ||
    status === "cooling_off" ||
    status === "awaiting_double_check" ||
    status === "batching" ||
    status === "unlocked";

  useEffect(() => {
    if (!isDebouncing) {
      setVerbIndex(0);
      if (status === "idle") {
        setLocalClickBurst(0);
      }
      return;
    }

    const interval = window.setInterval(() => {
      setVerbIndex((prev) => (prev + 1) % THINKING_VERBS.length);
    }, 450);

    return () => window.clearInterval(interval);
  }, [isDebouncing, status]);

  useEffect(() => {
    if (isRejected && !stampedRef.current) {
      stampedRef.current = true;
      playStampThud(muted);
    } else if (!isRejected) {
      stampedRef.current = false;
    }
  }, [isRejected, muted]);

  const effectiveConsolidatedClicks = useMemo(
    () => Math.max(rageClickCount, localClickBurst),
    [rageClickCount, localClickBurst],
  );

  const handleContainerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isRejected) {
      return;
    }
    const mode: PointerMode = e.pointerType === "touch" ? "touch" : "mouse";
    lastInputModeRef.current = mode;
    trackerRef.current.recordPointerMove(e.clientX, e.clientY, mode);
  };

  const handleCheckboxPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (isRejected) {
      return;
    }
    const mode: PointerMode = e.pointerType === "touch" ? "touch" : "mouse";
    lastInputModeRef.current = mode;
    trackerRef.current.recordPointerDown(e.clientX, e.clientY, mode);
  };

  const handleCheckboxTouchStart = (
    e: React.TouchEvent<HTMLButtonElement>,
  ) => {
    if (isRejected) {
      return;
    }
    lastInputModeRef.current = "touch";
    const touch = e.touches[0];
    if (touch) {
      trackerRef.current.recordPointerDown(
        touch.clientX,
        touch.clientY,
        "touch",
      );
    }
  };

  const handleCheckboxKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (isRejected) {
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      lastInputModeRef.current = "keyboard";
      trackerRef.current.recordKeyDown();
    }
  };

  const handleCheckboxActivate = (
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    if (isRejected) {
      return;
    }

    const nextBurst = localClickBurst + 1;
    setLocalClickBurst(nextBurst);

    const isKeyboardActivation =
      e.detail === 0 || lastInputModeRef.current === "keyboard";
    const mode: PointerMode = isKeyboardActivation
      ? "keyboard"
      : lastInputModeRef.current;

    const telemetry = trackerRef.current.finalize({
      checkboxEl: checkboxRef.current,
      clientX: e.clientX,
      clientY: e.clientY,
      pointerTypeOverride: mode,
      rageClickCount: nextBurst,
    });

    onVerifyAttempt(telemetry);
  };

  const handleResetClick = () => {
    trackerRef.current.reset();
    setLocalClickBurst(0);
    lastInputModeRef.current = "mouse";
    onReset();
  };

  return (
    <div
      onPointerMove={handleContainerPointerMove}
      className="w-full max-w-[440px] rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-6 text-[#0F172A] shadow-[0_2px_8px_rgba(15,23,42,0.06)] sm:p-7"
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#0F172A]">
            Human Verification Required
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            Please complete one quick check to view this Build-a-Thon submission.
          </p>
        </div>
        <ShieldCheck
          className="mt-0.5 h-6 w-6 shrink-0 text-[#2563EB]"
          aria-hidden="true"
        />
      </div>

      <button
        ref={checkboxRef}
        type="button"
        role="checkbox"
        aria-checked={isVerified}
        aria-busy={isDebouncing}
        aria-label="I am not a robot"
        disabled={isRejected}
        onPointerDown={handleCheckboxPointerDown}
        onTouchStart={handleCheckboxTouchStart}
        onKeyDown={handleCheckboxKeyDown}
        onClick={handleCheckboxActivate}
        className={`group flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
          isRejected
            ? "cursor-not-allowed border-[#FECACA] bg-[#FEF2F2]"
            : isDebouncing
              ? "cursor-pointer border-[#93C5FD] bg-[#EFF6FF]"
              : isVerified
                ? "border-[#86EFAC] bg-[#F0FDF4]"
                : "cursor-pointer border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8] hover:bg-[#F1F5F9]"
        }`}
      >
        <span className="flex items-center gap-3.5">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border-2 transition-colors ${
              isRejected
                ? "border-[#DC2626] bg-[#FFFFFF] text-[#DC2626]"
                : isDebouncing
                  ? "border-[#2563EB] bg-[#FFFFFF] text-[#2563EB]"
                  : isVerified
                    ? "border-[#16A34A] bg-[#16A34A] text-[#FFFFFF]"
                    : "border-[#94A3B8] bg-[#FFFFFF] group-hover:border-[#475569]"
            }`}
            aria-hidden="true"
          >
            {isDebouncing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isVerified ? (
              <Check className="h-4 w-4 stroke-[2.75]" />
            ) : isRejected ? (
              <AlertOctagon className="h-4 w-4" />
            ) : null}
          </span>

          <span className="text-[15px] font-medium text-[#0F172A]">
            I am not a robot
          </span>
        </span>

        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#475569]">
          v2.4
        </span>
      </button>

      {isDebouncing && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1E3A8A]"
        >
          <span className="font-mono font-medium">
            {THINKING_VERBS[verbIndex]}
          </span>
          {effectiveConsolidatedClicks > 1 && (
            <span className="rounded-full bg-[#DBEAFE] px-2.5 py-0.5 font-mono font-semibold tabular-nums text-[#1D4ED8]">
              {effectiveConsolidatedClicks} impatient clicks consolidated
            </span>
          )}
        </div>
      )}

      {isRejected && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4"
        >
          <div className="mb-3 flex justify-center">
            <div className="-rotate-2 rounded border-2 border-[#DC2626] bg-[#FFFFFF] px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-[#DC2626] shadow-sm">
              SUSPECTED TOASTER — 0 RETRIES
            </div>
          </div>
          <p className="text-sm leading-relaxed text-[#7F1D1D]">
            {rejectionReason ??
              "Pointer telemetry exhibited unnatural geometric precision (0ms hesitation, 100% linearity)."}
          </p>
          <button
            type="button"
            onClick={handleResetClick}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try Clicking Clumsier
          </button>
        </div>
      )}

      <div className="mt-5 border-t border-[#E2E8F0] pt-3.5">
        <p className="text-xs leading-relaxed text-[#475569]">
          By checking this box, you confirm you are a biological person
          requesting access to this submission. Pointer interaction timing may be
          evaluated to prevent automated scraping.
        </p>
      </div>
    </div>
  );
}
