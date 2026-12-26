import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CircleDot,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  FileText,
  Database,
  CheckCheck,
} from "lucide-react";
import {
  formatDeadlineDisplay,
  getDaysUntilDeadline,
  getMandatoryNeedsInputIds,
} from "../engine";
import type {
  Opportunity,
  ReadinessBreakdown,
  Requirement,
  Section,
  Stage,
  TabId,
} from "../types";
import { ScoreRing } from "./ScoreRing";
import { StageStepper } from "./StageStepper";

interface DashboardViewProps {
  opportunity: Opportunity;
  requirements: Requirement[];
  sections: Section[];
  readiness: ReadinessBreakdown;
  blockers: string[];
  hasSampleMissingEvidence: boolean;
  onSelectStage: (stage: Stage) => void;
  onJumpToRequirement: (reqId: string) => void;
  onNavigateTab: (tab: TabId) => void;
  onAutoAssignOwners: () => void;
  onGenerateDrafts: () => void;
  onAddMissingEvidence: () => void;
  onApproveAll: () => void;
  onRefreshDraftsAndApprove: () => void;
}

export function DashboardView({
  opportunity,
  requirements,
  sections,
  readiness,
  blockers,
  hasSampleMissingEvidence,
  onSelectStage,
  onJumpToRequirement,
  onNavigateTab,
  onAutoAssignOwners,
  onGenerateDrafts,
  onAddMissingEvidence,
  onApproveAll,
  onRefreshDraftsAndApprove,
}: DashboardViewProps) {
  const mandatoryGaps = requirements.filter(
    (r) => r.mandatory && r.evidenceIds.length === 0
  );
  const daysLeft = getDaysUntilDeadline(opportunity.deadlineISO);

  const step1Done =
    readiness.requirementsTotal > 0 &&
    readiness.requirementsWithOwner === readiness.requirementsTotal;
  const step2Done =
    sections.length > 0 && sections.every((s) => s.content.trim().length > 0);
  const step3Done = hasSampleMissingEvidence;
  const step4Done =
    sections.length > 0 && sections.every((s) => s.status === "Approved");
  const hasOutdatedOrMandatoryMarkers = sections.some(
    (s) => s.outdated || getMandatoryNeedsInputIds(s, requirements).length > 0
  );
  const step5Done = step2Done && step3Done && step4Done && !hasOutdatedOrMandatoryMarkers;

  const checklist = [
    {
      num: 1,
      label: "Auto-assign owners",
      detail: `${readiness.requirementsWithOwner}/${readiness.requirementsTotal} assigned`,
      done: step1Done,
      buttonLabel: step1Done ? "Re-run" : "Assign",
      icon: UserCheck,
      onClick: onAutoAssignOwners,
    },
    {
      num: 2,
      label: "Generate drafts",
      detail: `${sections.filter((s) => s.content.trim()).length}/${sections.length} drafted`,
      done: step2Done,
      buttonLabel: step2Done ? "Regenerate" : "Generate",
      icon: FileText,
      onClick: onGenerateDrafts,
    },
    {
      num: 3,
      label: "Add missing evidence",
      detail: hasSampleMissingEvidence ? "E12 & E13 added" : "Adds ISO 27001 & EU hosting",
      done: step3Done,
      buttonLabel: step3Done ? "Added" : "Add sample",
      disabled: step3Done,
      icon: Database,
      onClick: onAddMissingEvidence,
    },
    {
      num: 4,
      label: "Approve all",
      detail: `${readiness.sectionsApproved}/${readiness.sectionsTotal} approved`,
      done: step4Done,
      buttonLabel: step4Done ? "Approved" : "Approve all",
      icon: CheckCheck,
      onClick: onApproveAll,
    },
    {
      num: 5,
      label: "Refresh drafts and approve",
      detail: step5Done ? "Submission unlocked" : "Regenerates outdated sections",
      done: step5Done,
      buttonLabel: step5Done ? "Up to date" : "Refresh & approve",
      icon: RefreshCw,
      onClick: onRefreshDraftsAndApprove,
    },
  ];

  const getNextRecommendation = (): {
    title: string;
    detail: string;
    cta: string;
    action: () => void;
  } => {
    if (!step1Done) {
      return {
        title: "Assign requirement owners",
        detail: `${
          readiness.requirementsTotal - readiness.requirementsWithOwner
        } requirements have no owner assigned yet.`,
        cta: "Auto-assign owners",
        action: onAutoAssignOwners,
      };
    }
    if (mandatoryGaps.length > 0) {
      return {
        title: `Resolve ${mandatoryGaps.length} mandatory ${
          mandatoryGaps.length === 1 ? "gap" : "gaps"
        }`,
        detail: `Missing evidence for ${mandatoryGaps
          .map((g) => g.id)
          .join(", ")}. Verdict stays No-Go until covered.`,
        cta: "Review Evidence Library",
        action: () => onNavigateTab("evidence"),
      };
    }
    if (sections.some((s) => !s.content.trim())) {
      return {
        title: "Generate proposal drafts",
        detail: "Draft all five proposal sections using matched company evidence.",
        cta: "Go to Proposal",
        action: () => onNavigateTab("proposal"),
      };
    }
    if (hasOutdatedOrMandatoryMarkers) {
      return {
        title: "Refresh outdated drafts",
        detail:
          "New evidence covers previous gaps, but proposal text still needs regeneration to clear mandatory [NEEDS INPUT] markers.",
        cta: "Refresh drafts and approve",
        action: onRefreshDraftsAndApprove,
      };
    }
    if (!step4Done) {
      return {
        title: "Approve remaining proposal sections",
        detail: `${
          readiness.sectionsTotal - readiness.sectionsApproved
        } section(s) awaiting approval before submission.`,
        cta: "Go to Proposal",
        action: () => onNavigateTab("proposal"),
      };
    }
    return {
      title: "Ready for submission sign-off",
      detail:
        "All gates passed. Move the workflow stage to Ready to Submit or Submitted.",
      cta: "Open Proposal Exports",
      action: () => onNavigateTab("proposal"),
    };
  };

  const nextRec = getNextRecommendation();

  const verdictStyles =
    readiness.verdict === "Go"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : readiness.verdict === "Conditional"
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-rose-50 text-rose-800 border-rose-200";

  const verdictIcon =
    readiness.verdict === "Go" ? (
      <CheckCircle2 className="h-4 w-4 shrink-0" />
    ) : readiness.verdict === "Conditional" ? (
      <AlertTriangle className="h-4 w-4 shrink-0" />
    ) : (
      <ShieldAlert className="h-4 w-4 shrink-0" />
    );

  const breakdownRows = [
    {
      label: "Mandatory coverage",
      weight: 60,
      value: readiness.mandatoryScore,
      meta: `${readiness.mandatoryCovered} / ${readiness.mandatoryTotal}`,
      color: mandatoryGaps.length > 0 ? "bg-rose-500" : "bg-emerald-600",
    },
    {
      label: "Optional coverage",
      weight: 10,
      value: readiness.optionalScore,
      meta: `${readiness.optionalCovered} / ${readiness.optionalTotal}`,
      color: "bg-indigo-600",
    },
    {
      label: "Sections approved",
      weight: 20,
      value: readiness.sectionsScore,
      meta: `${readiness.sectionsApproved} / ${readiness.sectionsTotal}`,
      color: "bg-indigo-500",
    },
    {
      label: "Requirements owned",
      weight: 10,
      value: readiness.ownersScore,
      meta: `${readiness.requirementsWithOwner} / ${readiness.requirementsTotal}`,
      color: "bg-slate-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* 5-step Judge demo checklist */}
      <section
        aria-label="Judge demo checklist"
        className="rounded-xl border border-indigo-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />
            <h2 className="text-base font-semibold text-slate-900">
              Judge demo checklist
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Expected path: 56 (No-Go) → 66 → 86 (No-Go) → 98 (Go, locked) → 98 (Unlocked)
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {checklist.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className={`flex flex-col justify-between gap-3 rounded-lg border p-3.5 transition-colors ${
                  step.done
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                      Step {step.num}
                    </span>
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Icon className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 leading-snug">
                    {step.label}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 tabular-nums">
                    {step.detail}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={step.disabled}
                  onClick={step.onClick}
                  className={`w-full rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    step.done
                      ? "border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50 disabled:cursor-default disabled:opacity-75"
                      : "bg-indigo-600 text-white hover:bg-indigo-700"
                  }`}
                >
                  {step.buttonLabel}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top summary grid: Readiness Ring + Breakdown + Countdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Readiness card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold text-slate-900">
                  Submission Readiness
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  {opportunity.funder} · {opportunity.type} · {opportunity.id}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${verdictStyles}`}
              >
                {verdictIcon}
                {readiness.verdict}
              </span>
            </div>

            <div className="mt-6 flex flex-col items-center gap-5 sm:flex-row">
              <ScoreRing score={readiness.score} verdict={readiness.verdict} />
              <div className="space-y-3 text-center sm:text-left min-w-0">
                <p className="text-sm leading-relaxed text-slate-700">
                  {readiness.verdictReason}
                </p>
                <div className="rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-600 tabular-nums">
                  round(60×{readiness.mandatoryCovered}/{readiness.mandatoryTotal} + 10×
                  {readiness.optionalCovered}/{readiness.optionalTotal} + 20×
                  {readiness.sectionsApproved}/{readiness.sectionsTotal} + 10×
                  {readiness.requirementsWithOwner}/{readiness.requirementsTotal}) ={" "}
                  <strong className="text-slate-900">{readiness.score}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {formatDeadlineDisplay(opportunity.deadlineISO)}
            </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {daysLeft === null
                ? "No deadline set"
                : daysLeft >= 0
                  ? `${daysLeft} ${daysLeft === 1 ? "day" : "days"} remaining`
                  : `${Math.abs(daysLeft)} days past deadline`}
            </span>
          </div>
        </div>

        {/* Score breakdown bars */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Score Breakdown
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Weighted formula out of 100 points.
            </p>
            <div className="mt-5 space-y-4">
              {breakdownRows.map((row) => {
                const pct = row.weight > 0 ? Math.min(100, (row.value / row.weight) * 100) : 0;
                return (
                  <div key={row.label}>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-700">{row.label}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {row.meta} ·{" "}
                        <strong className="text-slate-900">
                          {row.value.toFixed(1)}/{row.weight}
                        </strong>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${row.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 text-xs text-slate-600 flex items-center justify-between gap-2">
            <span>Budget ceiling</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {opportunity.budgetCeiling}
            </span>
          </div>
        </div>

        {/* Next recommended action + deadline */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-3 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-700">
              <CircleDot className="h-3.5 w-3.5 shrink-0" />
              <span>Next recommended action</span>
            </div>
            <h2 className="mt-2 text-base font-semibold text-slate-900">
              {nextRec.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {nextRec.detail}
            </p>
          </div>

          <button
            type="button"
            onClick={nextRec.action}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
          >
            {nextRec.cta}
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>

      {/* Mandatory gaps list */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Mandatory Gaps ({mandatoryGaps.length})
          </h2>
          <p className="text-xs text-slate-500">
            Click any gap to open it in the Compliance Matrix.
          </p>
        </div>

        {mandatoryGaps.length === 0 ? (
          <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Every mandatory requirement has supporting evidence attached.</span>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {mandatoryGaps.map((gap) => (
              <li key={gap.id}>
                <button
                  type="button"
                  onClick={() => onJumpToRequirement(gap.id)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-rose-700">
                        {gap.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{gap.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-rose-700">Mandatory Gap</span>
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {gap.text}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Stage Stepper */}
      <StageStepper
        currentStage={opportunity.stage}
        blockers={blockers}
        submittedAt={opportunity.submittedAt}
        onSelectStage={onSelectStage}
      />
    </div>
  );
}
