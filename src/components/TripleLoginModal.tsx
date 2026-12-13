"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, Code2, Globe, Library } from "lucide-react";

export type TripleLoginModalProps = {
  onProceed: () => void;
};

const PRETEND_PROVIDERS = [
  { id: "google", label: "Pretend Google", icon: Globe },
  { id: "github", label: "Pretend GitHub", icon: Code2 },
  { id: "library", label: "Municipal Library Card", icon: Library },
] as const;

export function TripleLoginModal({ onProceed }: TripleLoginModalProps) {
  const [sworn, setSworn] = useState(false);

  return (
    <section
      aria-labelledby="triple-login-heading"
      className="rounded-xl border border-[#263348] bg-[#111827] p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="triple-login-heading"
          className="font-serif text-xl font-normal tracking-[-0.01em] text-[#F1F5F9]"
        >
          Multi-Authority Identity Attestation
        </h2>
        <span className="rounded-full border border-[#263348] bg-[#1E293B] px-2.5 py-0.5 font-mono text-xs text-[#D4A54A]">
          Ritual 1 of 2
        </span>
      </div>

      <p className="mb-4 text-sm leading-relaxed text-[#B6C3D6]">
        Per Memorandum 88-B, all unverified clickers must affirm simultaneous
        standing across three sovereign identity providers before approaching
        Bartholomew. No real passwords are collected.
      </p>

      <div
        className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
        aria-label="Simulated identity providers"
      >
        {PRETEND_PROVIDERS.map((provider) => {
          const Icon = provider.icon;
          return (
            <div
              key={provider.id}
              aria-disabled="true"
              className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                sworn
                  ? "bg-[#064E3B]/60 text-[#A7F3D0] ring-1 ring-[#34D399]"
                  : "bg-[#1E293B] text-[#B6C3D6]"
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    sworn ? "text-[#34D399]" : "text-[#94A3B8]"
                  }`}
                  aria-hidden="true"
                />
                <span>{provider.label}</span>
              </span>
              {sworn && (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[#34D399]"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>

      <label className="mb-4 flex cursor-pointer items-start gap-3 rounded-lg bg-[#1E293B] p-3.5 text-sm text-[#F1F5F9] transition-colors hover:bg-[#263348]/70">
        <input
          type="checkbox"
          checked={sworn}
          onChange={(e) => setSworn(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#94A3B8] accent-[#D4A54A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
        />
        <span className="leading-snug">
          I solemnly swear I own all three accounts (and remember at least one
          password)
        </span>
      </label>

      <button
        type="button"
        disabled={!sworn}
        onClick={onProceed}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4A54A] px-4 py-2.5 text-sm font-semibold text-[#0B1120] transition-colors hover:bg-[#E0B660] disabled:cursor-not-allowed disabled:bg-[#1E293B] disabled:text-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
      >
        <span>Continue to Ritual Compliance</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
}
