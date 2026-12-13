import { auditFaxMachinePermit } from "@/inngest/functions/audit-fax-machine-permit";
import { batchCertifyHumans } from "@/inngest/functions/batch-certify-humans";
import { intakeClick } from "@/inngest/functions/intake-click";
import { legacyTuringNotary } from "@/inngest/functions/legacy-turing-notary";
import { mintGreenCheckmark } from "@/inngest/functions/mint-green-checkmark";
import { rejectSimulatedBot } from "@/inngest/functions/reject-simulated-bot";
import { runForensicInspector } from "@/inngest/functions/run-forensic-inspector";
import { runHumanityInvestigation } from "@/inngest/functions/run-humanity-investigation";
import { survivalScorer } from "@/inngest/functions/survival-scorer";

export const functions = [
  intakeClick,
  rejectSimulatedBot,
  runHumanityInvestigation,
  runForensicInspector,
  auditFaxMachinePermit,
  legacyTuringNotary,
  mintGreenCheckmark,
  batchCertifyHumans,
  survivalScorer,
];

export {
  auditFaxMachinePermit,
  batchCertifyHumans,
  intakeClick,
  legacyTuringNotary,
  mintGreenCheckmark,
  rejectSimulatedBot,
  runForensicInspector,
  runHumanityInvestigation,
  survivalScorer,
};
