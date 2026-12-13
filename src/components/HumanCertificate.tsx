"use client";

import Image from "next/image";
import { Download, Printer, Award } from "lucide-react";
import type { VerificationRunRecord, VerifiedHumanRecord } from "@/lib/types";

export type HumanCertificateProps = {
  run: VerificationRunRecord;
  verifiedHuman: VerifiedHumanRecord | null;
};

function formatCertificateTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
}

function formatTribunalVariant(variant: string | null | undefined): string {
  if (variant === "existential-philosophy") {
    return "Existential Philosophy Tribunal";
  }
  if (variant === "cynical-compliance") {
    return "Cynical Compliance Tribunal";
  }
  return "Standard Bureau Advisory Panel";
}

function formatPriorityTier(tier: VerificationRunRecord["priorityTier"]): string {
  return tier === "vip-clumsy"
    ? "VIP Clumsy (+120s Human Wobble Lane)"
    : "Economy Suspicious (Standard Lane)";
}

function padLine(label: string, value: string, width = 66): string {
  const raw = `${label}: ${value}`;
  const clipped = raw.length > width ? `${raw.slice(0, width - 3)}...` : raw;
  return `| ${clipped.padEnd(width, " ")} |`;
}

function buildAsciiReceipt(
  run: VerificationRunRecord,
  verifiedHuman: VerifiedHumanRecord | null,
): string {
  const serial = verifiedHuman?.checkmarkSerial ?? run.checkmarkSerial ?? "UNASSIGNED";
  const alias =
    verifiedHuman?.signedName ?? verifiedHuman?.guestAlias ?? run.guestAlias;
  const variant = formatTribunalVariant(
    verifiedHuman?.tribunalVariant ?? run.tribunalVariant,
  );
  const issuedAt = formatCertificateTimestamp(
    verifiedHuman?.verifiedAt ?? run.updatedAt,
  );
  const batchLine = verifiedHuman
    ? `${verifiedHuman.batchId} (Batch of ${verifiedHuman.batchSize})`
    : "Pending Neon Ledger Flush";

  const border = `+${"-".repeat(68)}+`;
  const empty = `|${" ".repeat(68)}|`;

  return [
    border,
    "|       DEPARTMENT OF CURSOR AFFAIRS · BUREAU OF HUMANITY          |",
    "|           NOTARIZED CERTIFICATE OF VERIFIED HUMANITY               |",
    border,
    empty,
    padLine("Case Number", run.caseNumber),
    padLine("Checkmark Serial", serial),
    padLine("Certified Alias", alias),
    padLine("Priority Tier", formatPriorityTier(run.priorityTier)),
    padLine("Tribunal Variant", variant),
    padLine("Batch Ledger", batchLine),
    padLine("Issued At", issuedAt),
    padLine("Taxpayer Cost", `$${run.taxpayerCostUsd}`),
    empty,
    "| OFFICIAL RULING: Visitor is legally certified NOT a robot or       |",
    "| toaster. There is nothing else behind this checkbox.               |",
    empty,
    "| CONTEST RULE 4 ATTESTATION: No real poultry were harmed.           |",
    empty,
    "| SIGNED: Bartholomew, Senior Rubber Chicken                         |",
    "|         Ritual Compliance Officer (Employee of the Month 1997-2026)|",
    border,
    "",
  ].join("\n");
}

export function HumanCertificate({
  run,
  verifiedHuman,
}: HumanCertificateProps) {
  const serial = verifiedHuman?.checkmarkSerial ?? run.checkmarkSerial ?? "UNASSIGNED";
  const alias =
    verifiedHuman?.signedName ?? verifiedHuman?.guestAlias ?? run.guestAlias;
  const variant = formatTribunalVariant(
    verifiedHuman?.tribunalVariant ?? run.tribunalVariant,
  );
  const issuedAt = formatCertificateTimestamp(
    verifiedHuman?.verifiedAt ?? run.updatedAt,
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTxt = () => {
    const receipt = buildAsciiReceipt(run, verifiedHuman);
    const blob = new Blob([receipt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `human-certificate-${run.caseNumber.replace(/[^a-zA-Z0-9_-]/g, "")}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <article
      aria-label="Notarized Certificate of Verified Humanity"
      className="w-full bg-[#FAF5E6] text-[#1C1917] rounded-lg border-4 border-[#926B22] p-2 sm:p-3 print:border-2 print:shadow-none"
    >
      {/* Inner Gold Double-Border Seal */}
      <div className="border-2 border-[#D4A54A] rounded p-4 sm:p-8 space-y-6">
        {/* Header Crest */}
        <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b-2 border-[#D4A54A]/60 pb-5">
          <div className="space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#785314] font-semibold">
              United States Bureau of Carbon Verification
            </p>
            <h3 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-[#1C1917]">
              Notarized Certificate of Verified Humanity
            </h3>
            <p className="text-sm text-[#44403C]">
              Department of Cursor Affairs · Form 1040-CHK (Rev. 1997–2026)
            </p>
          </div>

          <div className="flex items-center gap-3 self-start shrink-0">
            <div className="border-2 border-[#926B22] bg-[#F3E9CE] p-1 rounded-sm">
              <Image
                src="/bartholomew.jpg"
                alt="Bartholomew, Senior Rubber Chicken — Ritual Compliance Officer"
                width={96}
                height={96}
                className="w-20 h-20 sm:w-24 sm:h-24 object-cover block"
              />
            </div>
          </div>
        </header>

        {/* Official Statement */}
        <div className="space-y-2 text-sm sm:text-base leading-relaxed text-[#292524]">
          <p>
            Be it officially entered into the Neon Public Ledger that{" "}
            <strong className="font-semibold text-[#1C1917]">{alias}</strong>{" "}
            has survived one (1) automated mouse trajectory prosecution, one (1)
            abandoned fax permit audit, two (2) attempts at legacy Turing
            notarization, one (1) overruled AI tribunal, and one (1) rubber
            chicken ceremony.
          </p>
        </div>

        {/* Certificate Metadata Grid */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 bg-[#F3E9CE]/70 border border-[#D4A54A]/70 rounded p-4 text-sm">
          <div>
            <dt className="font-mono text-[11px] uppercase tracking-wider text-[#785314] font-semibold">
              Case Number
            </dt>
            <dd className="font-mono font-semibold text-[#1C1917] tabular-nums">
              {run.caseNumber}
            </dd>
          </div>

          <div>
            <dt className="font-mono text-[11px] uppercase tracking-wider text-[#785314] font-semibold">
              Checkmark Serial
            </dt>
            <dd className="font-mono font-semibold text-[#1C1917] tabular-nums">
              {serial}
            </dd>
          </div>

          <div>
            <dt className="font-mono text-[11px] uppercase tracking-wider text-[#785314] font-semibold">
              Guest Alias
            </dt>
            <dd className="font-semibold text-[#1C1917]">{alias}</dd>
          </div>

          <div>
            <dt className="font-mono text-[11px] uppercase tracking-wider text-[#785314] font-semibold">
              Priority Tier
            </dt>
            <dd className="text-[#1C1917]">
              {formatPriorityTier(run.priorityTier)}
            </dd>
          </div>

          <div>
            <dt className="font-mono text-[11px] uppercase tracking-wider text-[#785314] font-semibold">
              Tribunal Variant
            </dt>
            <dd className="text-[#1C1917]">{variant}</dd>
          </div>

          <div>
            <dt className="font-mono text-[11px] uppercase tracking-wider text-[#785314] font-semibold">
              Notarized Timestamp
            </dt>
            <dd className="font-mono text-xs sm:text-sm text-[#1C1917] tabular-nums">
              {issuedAt}
            </dd>
          </div>

          {verifiedHuman ? (
            <div className="sm:col-span-2 pt-1 border-t border-[#D4A54A]/40">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[#785314] font-semibold">
                Batch Certification Ledger
              </dt>
              <dd className="font-mono text-xs sm:text-sm text-[#1C1917]">
                {verifiedHuman.batchId} · Batch of {verifiedHuman.batchSize}
              </dd>
            </div>
          ) : null}
        </dl>

        {/* Gold Seal & Signature Footer */}
        <footer className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-2 border-t-2 border-[#D4A54A]/60">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full border-2 border-[#926B22] bg-[#F3E9CE] flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-[#926B22]" aria-hidden="true" />
            </div>
            <div className="text-xs text-[#44403C] space-y-0.5">
              <p className="font-semibold text-[#1C1917]">
                Official Federal Seal · Valid for 1 Checkbox
              </p>
              <p>
                Contest Rule 4 Attestation: Zero real poultry were harmed during
                this ritual.
              </p>
            </div>
          </div>

          <div className="sm:text-right space-y-1">
            <p className="font-serif italic text-lg text-[#1C1917] border-b border-[#1C1917] pb-0.5 inline-block">
              Bartholomew
            </p>
            <p className="text-xs font-semibold text-[#1C1917]">
              Bartholomew, Senior Rubber Chicken — Ritual Compliance Officer
            </p>
            <p className="text-[11px] font-mono text-[#785314]">
              Employee of the Month, 1997–2026
            </p>
          </div>
        </footer>

        {/* Actions (hidden when printing) */}
        <div className="flex flex-wrap items-center gap-3 pt-2 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold bg-[#1C1917] text-[#FAF5E6] hover:bg-[#292524] transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] focus-visible:outline-offset-2"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Print Certificate
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold bg-[#F3E9CE] text-[#1C1917] border border-[#926B22] hover:bg-[#E8DAB2] transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] focus-visible:outline-offset-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Download Receipt (.txt)
          </button>
        </div>
      </div>
    </article>
  );
}
