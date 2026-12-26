import { Check, Lock, ChevronLeft, ChevronRight } from "lucide-react";
import { STAGES } from "../seed";
import type { Stage } from "../types";

interface StageStepperProps {
  currentStage: Stage;
  blockers: string[];
  submittedAt?: string;
  onSelectStage: (stage: Stage) => void;
}

const LOCKED_STAGES: ReadonlySet<Stage> = new Set(["Ready to Submit", "Submitted"]);

export function StageStepper({
  currentStage,
  blockers,
  submittedAt,
  onSelectStage,
}: StageStepperProps) {
  const currentIndex = STAGES.indexOf(currentStage);
  const isLocked = blockers.length > 0;

  const canGoBack = currentIndex > 0;
  const nextStage = currentIndex < STAGES.length - 1 ? STAGES[currentIndex + 1] : null;
  const canGoForward =
    nextStage !== null && (!LOCKED_STAGES.has(nextStage) || !isLocked);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Submission Workflow
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Tracks internal progress only; marking Submitted does not send anything to the funder.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={() => canGoBack && onSelectStage(STAGES[currentIndex - 1])}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={() => nextStage && canGoForward && onSelectStage(nextStage)}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 whitespace-nowrap"
          >
            {nextStage ? `Move to ${nextStage}` : "Completed"}
            {nextStage && <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto pb-1">
        <ol className="flex min-w-[640px] items-start gap-2">
          {STAGES.map((stage, idx) => {
            const isActive = idx === currentIndex;
            const isCompleted = idx < currentIndex;
            const stageLocked = LOCKED_STAGES.has(stage) && isLocked;

            return (
              <li key={stage} className="flex-1 min-w-0">
                <button
                  type="button"
                  disabled={stageLocked}
                  onClick={() => !stageLocked && onSelectStage(stage)}
                  className={`group flex w-full flex-col items-start gap-2 rounded-lg p-2.5 text-left transition-colors ${
                    isActive
                      ? "bg-indigo-50 ring-1 ring-indigo-200"
                      : stageLocked
                        ? "cursor-not-allowed opacity-60"
                        : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex w-full items-center gap-2">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        isActive
                          ? "bg-indigo-600 text-white"
                          : isCompleted
                            ? "bg-emerald-600 text-white"
                            : stageLocked
                              ? "bg-slate-200 text-slate-600"
                              : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : stageLocked ? (
                        <Lock className="h-3 w-3" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    {idx < STAGES.length - 1 && (
                      <span
                        aria-hidden="true"
                        className={`h-0.5 flex-1 ${
                          isCompleted ? "bg-emerald-500" : "bg-slate-200"
                        }`}
                      />
                    )}
                  </div>
                  <span
                    className={`text-xs font-medium leading-tight ${
                      isActive ? "text-indigo-900" : "text-slate-700"
                    }`}
                  >
                    {stage}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {submittedAt && currentStage === "Submitted" && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Recorded as Submitted on{" "}
          <span className="font-mono font-medium">
            {new Date(submittedAt).toLocaleString()}
          </span>
          . Status is tracked locally only — nothing has been transmitted to the funder.
        </div>
      )}

      {isLocked && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Ready to Submit and Submitted are locked ({blockers.length}{" "}
              {blockers.length === 1 ? "blocker" : "blockers"})
            </span>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-rose-800">
            {blockers.map((blocker, i) => (
              <li key={i}>{blocker}</li>
            ))}
          </ul>
        </div>
      )}

      {!isLocked && currentStage !== "Submitted" && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          All submission gates passed: zero mandatory gaps, all 5 sections Approved, and no mandatory [NEEDS INPUT] markers remain. You may move to Ready to Submit or Submitted.
        </div>
      )}
    </div>
  );
}
