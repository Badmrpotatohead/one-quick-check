"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Award, Cpu, PenLine, RotateCcw } from "lucide-react";
import { GUESTBOOK_NAME_MAX } from "@/lib/guestbook";
import type { RunSnapshotResponse } from "@/lib/types";
import { HumanCertificate } from "./HumanCertificate";
import { PrimitiveProofReceipt } from "./PrimitiveProofReceipt";

export type GeoCitiesRevealProps = {
  snapshot: RunSnapshotResponse;
  onRestart: () => void;
};

function formatGuestbookTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function GeoCitiesReveal({ snapshot, onRestart }: GeoCitiesRevealProps) {
  const [showCertificate, setShowCertificate] = useState(false);
  const [showProof, setShowProof] = useState(false);

  // Polling stops once a run is unlocked, so a fresh signature is kept locally
  // and laid over the snapshot rather than waiting for a refetch.
  const [nameDraft, setNameDraft] = useState("");
  const [localSignedName, setLocalSignedName] = useState<string | null>(null);
  const [signError, setSignError] = useState<string | null>(null);
  const [isSigning, setIsSigning] = useState(false);

  const ownEntry = snapshot.verifiedHuman;
  const signedName = localSignedName ?? ownEntry?.signedName ?? null;
  const canSign = Boolean(ownEntry) && !ownEntry?.isSynthetic && !signedName;
  const ownEntryWithSignature = ownEntry ? { ...ownEntry, signedName } : null;

  async function handleSignGuestbook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSigning) return;
    const name = nameDraft.trim();
    if (!name) {
      setSignError("Type a name first. The guestbook does not accept silence.");
      return;
    }
    setIsSigning(true);
    setSignError(null);
    try {
      const res = await fetch(
        `/api/runs/${encodeURIComponent(snapshot.run.id)}/guestbook`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      );
      const data = (await res.json().catch(() => null)) as {
        signedName?: string;
        error?: string;
      } | null;
      if (data?.signedName) {
        setLocalSignedName(data.signedName);
        setNameDraft("");
      } else {
        setSignError(
          data?.error ?? "The guestbook jammed. Please try signing again.",
        );
      }
    } catch {
      setSignError("The guestbook jammed. Please try signing again.");
    } finally {
      setIsSigning(false);
    }
  }

  const paddedCounter = String(
    Math.max(1, snapshot.totalVerifiedHumans),
  ).padStart(6, "0");

  const activeSerial =
    snapshot.verifiedHuman?.checkmarkSerial ??
    snapshot.run.checkmarkSerial ??
    "CHK-VERIFIED";

  return (
    <div
      className="min-h-screen w-full text-[#FFFFFF] px-3 sm:px-6 py-6 sm:py-10 overflow-x-hidden"
      style={{
        backgroundColor: "#000033",
        backgroundImage: [
          "radial-gradient(1.5px 1.5px at 18px 26px, #FFFFFF 98%, transparent 100%)",
          "radial-gradient(1px 1px at 64px 88px, #00FFFF 98%, transparent 100%)",
          "radial-gradient(1.5px 1.5px at 112px 42px, #FFFF00 98%, transparent 100%)",
          "radial-gradient(1px 1px at 94px 120px, #FFFFFF 98%, transparent 100%)",
          "radial-gradient(1px 1px at 34px 104px, #00FF00 98%, transparent 100%)",
        ].join(", "),
        backgroundSize: "140px 140px",
      }}
    >
      <style>{`
        @keyframes geocities-marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        @keyframes geocities-blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0.35; }
        }
        .geocities-marquee-track {
          display: flex;
          width: max-content;
          animation: geocities-marquee 20s linear infinite;
        }
        .geocities-blink {
          animation: geocities-blink 1.2s steps(1, end) infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .geocities-marquee-track,
          .geocities-blink {
            animation: none;
          }
        }
        .win95-btn {
          background-color: #C0C0C0;
          color: #000000;
          border-top: 2px solid #FFFFFF;
          border-left: 2px solid #FFFFFF;
          border-right: 2px solid #404040;
          border-bottom: 2px solid #404040;
          box-shadow: inset -1px -1px 0 #808080, inset 1px 1px 0 #DFDFDF;
        }
        .win95-btn:hover {
          background-color: #D4D4D4;
        }
        .win95-btn:active {
          border-top: 2px solid #404040;
          border-left: 2px solid #404040;
          border-right: 2px solid #FFFFFF;
          border-bottom: 2px solid #FFFFFF;
          box-shadow: inset 1px 1px 0 #808080;
          transform: translate(1px, 1px);
        }
      `}</style>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Scrolling Marquee Ribbon */}
        <div
          aria-label="GeoCities Welcome Marquee"
          className="w-full overflow-hidden bg-[#000022] border-2 border-[#C0C0C0] py-2 print:hidden"
          style={{ borderStyle: "ridge" }}
        >
          <div className="geocities-marquee-track font-mono text-xs sm:text-sm font-bold text-[#FFFF00] tracking-wide whitespace-nowrap">
            <span className="px-6">
              *** WELCOME TO MY WEBSITE!!! *** CONGRATULATIONS ON BEING LEGALLY
              HUMAN *** BEST VIEWED IN NETSCAPE NAVIGATOR 4.0 ***
            </span>
            <span className="px-6" aria-hidden="true">
              *** WELCOME TO MY WEBSITE!!! *** CONGRATULATIONS ON BEING LEGALLY
              HUMAN *** BEST VIEWED IN NETSCAPE NAVIGATOR 4.0 ***
            </span>
          </div>
        </div>

        {/* Classic Black & Yellow Striped UNDER CONSTRUCTION Divider */}
        <div
          className="w-full border-2 border-[#C0C0C0] bg-[#000000] overflow-hidden print:hidden"
          style={{ borderStyle: "ridge" }}
        >
          <div
            aria-hidden="true"
            className="h-2.5 w-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #FFFF00 0px, #FFFF00 12px, #000000 12px, #000000 24px)",
            }}
          />
          <div className="py-1.5 px-3 text-center bg-[#000000]">
            <span className="geocities-blink font-mono text-xs sm:text-sm font-bold tracking-widest text-[#FFFF00] uppercase">
              UNDER CONSTRUCTION — LAST UPDATED DEC 1997 (AND ALSO DEC 2026)
            </span>
          </div>
          <div
            aria-hidden="true"
            className="h-2.5 w-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #FFFF00 0px, #FFFF00 12px, #000000 12px, #000000 24px)",
            }}
          />
        </div>

        {/* Centerpiece Punchline Box */}
        <main
          className="bg-[#000022] border-4 border-[#C0C0C0] p-5 sm:p-8 text-center space-y-6 print:hidden"
          style={{ borderStyle: "ridge" }}
        >
          <div className="flex flex-col items-center gap-4">
            <div
              className="border-4 border-[#C0C0C0] bg-[#000000] p-1.5"
              style={{ borderStyle: "ridge" }}
            >
              <Image
                src="/bartholomew.jpg"
                alt="Bartholomew, Senior Rubber Chicken — Ritual Compliance Officer"
                width={144}
                height={144}
                className="w-28 h-28 sm:w-36 sm:h-36 object-cover block"
              />
            </div>

            <p className="font-mono text-xs text-[#00FFFF]">
              HOSTED BY BARTHOLOMEW · CASE {snapshot.run.caseNumber} · SERIAL{" "}
              {activeSerial}
            </p>
          </div>

          <div className="space-y-4 max-w-2xl mx-auto">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-wide text-[#FFFF00]">
              WELCOME TO MY WEBSITE!!!
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[#FFFFFF]">
              You have successfully verified that you are human. There is
              nothing else. This entire website exists to check one checkbox.
              Thank you for your cooperation.{" "}
              <span className="text-[#00FFFF] font-semibold">
                This page is best viewed in Netscape Navigator.
              </span>
            </p>
          </div>

          {/* Primary Windows 95 Beveled CTA Button */}
          <div className="pt-2 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="win95-btn inline-flex items-center justify-center gap-2 px-5 py-3 text-sm sm:text-base font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFFF00] focus-visible:outline-offset-4"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>View the ACTUAL contest submission</span>
            </button>
            <p className="font-mono text-xs text-[#00FF00]">
              Official Build-a-Thon Entry · Requires Netscape Navigator 4.0+
            </p>
          </div>

          {/* Authentic Green-on-Black LED Visitor Hit Counter */}
          <div className="pt-2 flex justify-center">
            <div
              className="inline-flex flex-wrap items-center justify-center gap-2 bg-[#000000] border-2 border-[#C0C0C0] px-4 py-2 font-mono"
              style={{ borderStyle: "ridge" }}
            >
              <span className="text-xs sm:text-sm text-[#00FF41] tracking-wider font-bold">
                YOU ARE HUMAN VISITOR #
                <span className="tabular-nums text-base sm:text-lg">
                  {paddedCounter}
                </span>
              </span>
            </div>
          </div>
        </main>

        {/* Retro Bordered HTML-Table Guestbook of Certified Non-Robots */}
        <section
          aria-label="Guestbook of Certified Non-Robots"
          className="bg-[#000022] border-4 border-[#C0C0C0] p-4 sm:p-6 space-y-4 print:hidden"
          style={{ borderStyle: "ridge" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C0C0C0]/50 pb-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#00FFFF]">
              Guestbook of Certified Non-Robots
            </h2>
            <span className="font-mono text-xs text-[#FFFF00]">
              Public aliases by the Bureau · Batched via Inngest Day 11
            </span>
          </div>

          {canSign ? (
            <form
              onSubmit={handleSignGuestbook}
              className="border-2 border-[#C0C0C0] bg-[#000044] p-3 sm:p-4 space-y-2"
              style={{ borderStyle: "ridge" }}
            >
              <label
                htmlFor="guestbook-name"
                className="block font-mono text-xs sm:text-sm font-bold text-[#FFFF00]"
              >
                You got through. Sign my guestbook!!!
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="guestbook-name"
                  type="text"
                  value={nameDraft}
                  onChange={(e) => {
                    setNameDraft(e.target.value);
                    if (signError) setSignError(null);
                  }}
                  maxLength={GUESTBOOK_NAME_MAX}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Your name"
                  aria-describedby="guestbook-name-help"
                  aria-invalid={signError ? true : undefined}
                  className="min-w-0 flex-1 basis-48 bg-[#FFFFFF] px-3 py-2 font-mono text-sm text-[#000000] placeholder:text-[#555555] border-2 border-t-[#404040] border-l-[#404040] border-r-[#FFFFFF] border-b-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-[#FFFF00] focus-visible:outline-offset-2"
                />
                <button
                  type="submit"
                  disabled={isSigning}
                  className="win95-btn inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#FFFF00] focus-visible:outline-offset-2"
                >
                  <PenLine className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isSigning ? "Signing..." : "Sign Guestbook"}</span>
                </button>
              </div>
              <p
                id="guestbook-name-help"
                className="font-mono text-[11px] text-[#FFFFFF]"
              >
                Up to {GUESTBOOK_NAME_MAX} characters. Ink is permanent. Only
                you will see your name here: everyone else sees your
                Bureau-issued alias.
              </p>
              {signError ? (
                <p role="alert" className="font-mono text-xs text-[#FF8080]">
                  {signError}
                </p>
              ) : null}
            </form>
          ) : signedName ? (
            <p
              role="status"
              className="border-2 border-[#C0C0C0] bg-[#000044] px-3 py-2 font-mono text-xs sm:text-sm text-[#00FF00]"
              style={{ borderStyle: "ridge" }}
            >
              Signed as <span className="font-bold">{signedName}</span>. Only
              you can see this. To the public you remain{" "}
              <span className="font-bold">{ownEntry?.guestAlias}</span>. Thank
              you for visiting my website!!!
            </p>
          ) : null}

          {snapshot.recentHumans.length === 0 ? (
            <p className="font-mono text-sm text-[#FFFFFF] py-4 text-center">
              Your certification batch is sealing into the Neon ledger...
            </p>
          ) : (
            <div className="overflow-x-auto border-2 border-[#C0C0C0]">
              <table className="w-full min-w-[600px] border-collapse text-left font-mono text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#000044] text-[#FFFF00] border-b-2 border-[#C0C0C0]">
                    <th className="px-3 py-2.5 border-r border-[#C0C0C0]/60">
                      Guest
                    </th>
                    <th className="px-3 py-2.5 border-r border-[#C0C0C0]/60">
                      Checkmark Serial
                    </th>
                    <th className="px-3 py-2.5 border-r border-[#C0C0C0]/60">
                      Batch ID
                    </th>
                    <th className="px-3 py-2.5 border-r border-[#C0C0C0]/60">
                      Batch Size
                    </th>
                    <th className="px-3 py-2.5">Verified At</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.recentHumans.map((entry) => {
                    const entrySignedName =
                      entry.runId === snapshot.run.id
                        ? signedName
                        : entry.signedName;
                    return (
                    <tr
                      key={entry.id}
                      className="border-b border-[#C0C0C0]/40 odd:bg-[#000022] even:bg-[#000038] text-[#FFFFFF]"
                    >
                      <td className="px-3 py-2 border-r border-[#C0C0C0]/40 font-semibold text-[#00FF00]">
                        {entrySignedName ?? entry.guestAlias}
                        {entrySignedName ? (
                          <span className="ml-2 text-[11px] px-1.5 py-0.5 bg-[#000000] border border-[#FFFF00] text-[#FFFF00]">
                            Your signature
                          </span>
                        ) : null}
                        {entry.isSynthetic ? (
                          <span className="ml-2 text-[11px] px-1.5 py-0.5 bg-[#000055] border border-[#00FFFF] text-[#00FFFF]">
                            Synthetic
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 border-r border-[#C0C0C0]/40 tabular-nums text-[#FFFF00]">
                        {entry.checkmarkSerial}
                      </td>
                      <td className="px-3 py-2 border-r border-[#C0C0C0]/40 text-[#FFFFFF]">
                        {entry.batchId}
                      </td>
                      <td className="px-3 py-2 border-r border-[#C0C0C0]/40">
                        <span className="inline-block px-2 py-0.5 bg-[#000000] border border-[#00FFFF] text-[#00FFFF] tabular-nums font-bold">
                          Batch of {entry.batchSize}
                        </span>
                      </td>
                      <td className="px-3 py-2 tabular-nums text-[#FFFFFF]">
                        {formatGuestbookTime(entry.verifiedAt)}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="font-mono text-[11px] leading-relaxed text-[#FFFFFF]">
            Rows tagged Synthetic are a crowd of 12 pretend applicants the
            Bureau summons behind each certified human (one crowd every 45
            seconds at most), so batching, priority, throttling and concurrency
            all run under load. Watch the Batch Size column.
          </p>
        </section>

        {/* Judge & Visitor Expandable Panels (Certificate + 12-Primitive Proof Receipt) */}
        <section
          aria-label="Official Documents and Judge Proof"
          className="space-y-4"
        >
          <div
            className="bg-[#000022] border-4 border-[#C0C0C0] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 print:hidden"
            style={{ borderStyle: "ridge" }}
          >
            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-bold text-[#FFFF00]">
                Official Documentation &amp; Judge&apos;s Proof
              </h2>
              <p className="text-xs sm:text-sm text-[#FFFFFF]">
                Inspect your Bartholomew-signed certificate or verify all 12
                Inngest workflow primitives executed on this run.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCertificate((prev) => !prev)}
                aria-expanded={showCertificate}
                aria-controls="geocities-certificate-panel"
                className="win95-btn inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFFF00] focus-visible:outline-offset-2"
              >
                <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {showCertificate
                    ? "Hide Human Certificate"
                    : "Notarized Human Certificate"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowProof((prev) => !prev)}
                aria-expanded={showProof}
                aria-controls="geocities-proof-panel"
                className="win95-btn inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00FFFF] focus-visible:outline-offset-2"
              >
                <Cpu className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {showProof
                    ? "Hide 12-Primitive Proof"
                    : "12-Primitive Proof Receipt"}
                </span>
              </button>
            </div>
          </div>

          {showCertificate ? (
            <div id="geocities-certificate-panel">
              <HumanCertificate
                run={snapshot.run}
                verifiedHuman={ownEntryWithSignature}
              />
            </div>
          ) : null}

          {showProof ? (
            <div id="geocities-proof-panel" className="print:hidden">
              <PrimitiveProofReceipt
                trace={snapshot.run.primitiveTrace}
                events={snapshot.events}
                forensics={snapshot.forensics}
                verifiedHuman={snapshot.verifiedHuman}
                run={snapshot.run}
              />
            </div>
          ) : null}
        </section>

        {/* Classic 1997 Webring Footer */}
        <footer className="text-center font-mono text-xs text-[#00FFFF] py-3 print:hidden">
          [ &lt;- Prev Site | One Quick Check Webring | Next Site -&gt; ] ·
          Contest Rule 4 Certified: Zero Real Poultry Harmed
        </footer>
      </div>
    </div>
  );
}
