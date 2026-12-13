"use client";

import React, { useEffect, useRef, useState } from "react";
import { Gavel, Loader2, Scale, Stamp } from "lucide-react";
import type { TribunalMessageRecord, TribunalVariant } from "@/lib/types";
import { playStampThud } from "@/lib/sound";

export type TribunalFeedProps = {
  variant: TribunalVariant | null;
  messages: TribunalMessageRecord[];
  ruling: "PROBABLY_HUMAN" | "SUSPECTED_TOASTER" | null;
  tribunalOverridden: boolean;
  isDeliberating: boolean;
  muted: boolean;
};

const DELIBERATION_VERBS = [
  "Cross-examining cursor wobble...",
  "Reviewing toaster jurisprudence...",
  "Debating biological intent...",
  "Weighing existential sincerity...",
  "Drafting advisory verdict...",
] as const;

export function TribunalFeed({
  variant,
  messages,
  ruling,
  tribunalOverridden,
  isDeliberating,
  muted,
}: TribunalFeedProps) {
  const [verbIdx, setVerbIdx] = useState(0);
  const stampPlayedRef = useRef(false);

  useEffect(() => {
    if (!isDeliberating || tribunalOverridden) {
      return;
    }
    const id = window.setInterval(() => {
      setVerbIdx((prev) => (prev + 1) % DELIBERATION_VERBS.length);
    }, 550);
    return () => window.clearInterval(id);
  }, [isDeliberating, tribunalOverridden]);

  useEffect(() => {
    if (tribunalOverridden && !stampPlayedRef.current) {
      stampPlayedRef.current = true;
      playStampThud(muted);
    } else if (!tribunalOverridden) {
      stampPlayedRef.current = false;
    }
  }, [tribunalOverridden, muted]);

  const variantLabel =
    variant === "cynical-compliance"
      ? "Cynical Compliance Panel"
      : variant === "existential-philosophy"
        ? "Existential Philosophy Panel"
        : "Assigning Panel (50/50 Eval)";

  return (
    <section
      aria-labelledby="tribunal-heading"
      className="relative overflow-hidden rounded-xl border border-[#263348] bg-[#111827] p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="tribunal-heading"
          className="font-serif text-xl font-normal tracking-[-0.01em] text-[#F1F5F9]"
        >
          Automated Humanity Tribunal
        </h2>
        <span className="rounded-full border border-[#263348] bg-[#1E293B] px-3 py-0.5 font-mono text-xs text-[#D4A54A]">
          {variantLabel}
        </span>
      </div>

      {messages.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-lg bg-[#1E293B] px-3.5 py-3 text-sm text-[#B6C3D6]">
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-[#F59E0B]"
            aria-hidden="true"
          />
          <span className="font-mono text-xs">
            {DELIBERATION_VERBS[verbIdx]}
          </span>
        </div>
      ) : (
        <ol
          aria-live="polite"
          className="divide-y divide-[#263348] rounded-lg bg-[#1E293B]"
        >
          {messages.map((msg) => {
            const isProsecutor = msg.speaker === "prosecutor";
            return (
              <li key={msg.id} className="px-4 py-3">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold ${
                      isProsecutor ? "text-[#FCA5A5]" : "text-[#7DD3FC]"
                    }`}
                  >
                    {isProsecutor ? (
                      <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {msg.speakerLabel}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                    Turn {msg.turnNumber}
                    {msg.usedFallback ? " · Scripted Bench" : ""}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#F1F5F9]">
                  {msg.content}
                </p>
              </li>
            );
          })}
        </ol>
      )}

      {isDeliberating && !tribunalOverridden && messages.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex items-center gap-2 font-mono text-xs text-[#F59E0B]"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{DELIBERATION_VERBS[verbIdx]}</span>
        </div>
      )}

      {ruling && !tribunalOverridden && (
        <div className="mt-3 flex items-center justify-between rounded-lg bg-[#1E293B] px-3.5 py-2 font-mono text-xs text-[#B6C3D6]">
          <span>Provisional Ruling</span>
          <span className="font-semibold text-[#34D399]">
            {ruling.replace("_", " ")}
          </span>
        </div>
      )}

      {tribunalOverridden && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-start gap-2.5 rounded-lg border-2 border-[#EF4444] bg-[#0B1120] px-4 py-3 text-[#FCA5A5] shadow-md sm:-rotate-[0.8deg]"
        >
          <Stamp
            className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]"
            aria-hidden="true"
          />
          <p className="font-mono text-xs font-bold uppercase leading-relaxed tracking-wider text-[#FCA5A5]">
            VERDICT OVERRULED — ADVISORY ONLY (STAFFING SHORTAGE). PROCEED TO
            MANDATORY RITUAL.
          </p>
        </div>
      )}
    </section>
  );
}
