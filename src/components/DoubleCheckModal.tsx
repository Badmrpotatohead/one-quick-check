"use client";

import React, { useState } from "react";
import { Check, Loader2, ShieldCheck } from "lucide-react";

export type DoubleCheckModalProps = {
  confirming: boolean;
  onConfirm: () => void;
};

export function DoubleCheckModal({
  confirming,
  onConfirm,
}: DoubleCheckModalProps) {
  const [holdOnToast, setHoldOnToast] = useState(false);

  return (
    <section
      aria-labelledby="double-check-heading"
      className="rounded-xl border border-[#34D399] bg-[#111827] p-6"
    >
      <div className="mb-4 flex items-center gap-3 rounded-lg bg-[#064E3B]/50 px-4 py-3">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#16A34A] text-[#FFFFFF]"
          aria-hidden="true"
        >
          <Check className="h-4 w-4 stroke-[2.75]" />
        </span>
        <div>
          <div className="text-sm font-semibold text-[#A7F3D0]">
            Verification Succeeded!
          </div>
          <div className="font-mono text-xs text-[#6EE7B7]">
            I am not a robot · Provisional checkmark stamped
          </div>
        </div>
      </div>

      <div className="mb-4 flex items-start gap-2.5">
        <ShieldCheck
          className="mt-1 h-5 w-5 shrink-0 text-[#D4A54A]"
          aria-hidden="true"
        />
        <div>
          <h2
            id="double-check-heading"
            className="font-serif text-xl font-normal text-[#F1F5F9]"
          >
            Wait. Just to double-check: did you MEAN to succeed?
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#B6C3D6]">
            Day 4 Wait-for-Event requires an explicit post-success confirmation
            before minting your permanent serial and sealing the ledger.
          </p>
        </div>
      </div>

      {holdOnToast && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-lg border border-[#F59E0B] bg-[#1E293B] px-3.5 py-2.5 text-xs font-medium text-[#FDE68A]"
        >
          Too late, the forms are already notarized—please confirm.
        </div>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          disabled={confirming}
          onClick={onConfirm}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#34D399] px-4 py-2.5 text-sm font-semibold text-[#0B1120] transition-colors hover:bg-[#6EE7B7] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
        >
          {confirming && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {confirming ? "Sealing Human Ledger..." : "Yes, I Meant to Succeed"}
          </span>
        </button>

        <button
          type="button"
          disabled={confirming}
          onClick={() => setHoldOnToast(true)}
          className="inline-flex items-center justify-center rounded-lg border border-[#263348] bg-[#1E293B] px-4 py-2.5 text-sm font-medium text-[#F1F5F9] transition-colors hover:bg-[#263348] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
        >
          Wait, Hold On
        </button>
      </div>
    </section>
  );
}
