import { ArrowLeft, ArrowRight, CheckCircle2, Info } from "lucide-react";
import type { TabId } from "../types";

interface FeatureClaim {
  num: number;
  claim: string;
  steps: string;
  expected: string;
  targetTab: TabId;
  buttonLabel: string;
}

const FEATURE_CLAIMS: FeatureClaim[] = [
  {
    num: 1,
    claim: "Extracts mandatory and optional requirements from pasted or uploaded RFP text.",
    steps: 'Open Intake, click "Load sample RFP", then click "Extract requirements" and confirm.',
    expected: 'Displays summary "14 requirements: 10 mandatory, 4 optional" without splitting decimal standards like WCAG 2.2.',
    targetTab: "intake",
    buttonLabel: "Try it in Intake",
  },
  {
    num: 2,
    claim: "Reads the deadline and budget ceiling and shows a countdown.",
    steps: "Open Dashboard (or check Opportunity Details in Intake) for the seeded Northbridge City Council RFP.",
    expected: "Shows deadline 29 January 2027, 17:00 UTC with a live countdown in days and budget ceiling USD 250,000.",
    targetTab: "dashboard",
    buttonLabel: "Try it in Dashboard",
  },
  {
    num: 3,
    claim: "Matches requirements to an editable evidence library and flags gaps.",
    steps: 'Open Compliance Matrix and click the "Gaps" filter tab.',
    expected: "ISO 27001 (R3), EU data hosting (R6), and multilingual interface (R13) are flagged as Gaps; 8 of 10 mandatory and 3 of 4 optional are Covered.",
    targetTab: "compliance",
    buttonLabel: "Try it in Compliance",
  },
  {
    num: 4,
    claim: "Updates matches and score instantly when evidence is added.",
    steps: 'Open Evidence Library and click "Add sample ISO 27001 and EU hosting evidence", then check Dashboard.',
    expected: "R3 and R6 match E12 and E13 immediately; mandatory coverage jumps to 10/10 and the readiness score updates in real time.",
    targetTab: "evidence",
    buttonLabel: "Try it in Evidence",
  },
  {
    num: 5,
    claim: "Generates five proposal sections with evidence citations and never fills gaps with invented facts.",
    steps: 'Open Proposal and click "Generate all drafts". Inspect Technical and Security Approach.',
    expected: "Produces five editable sections citing [E#] evidence IDs. Uncovered requirements appear strictly as [NEEDS INPUT: requirement R# - ...] markers.",
    targetTab: "proposal",
    buttonLabel: "Try it in Proposal",
  },
  {
    num: 6,
    claim: "Scores readiness out of 100 with a visible formula and a Go / Conditional / No-Go verdict.",
    steps: "Open Dashboard and inspect the readiness ring, formula breakdown bars, and Judge demo checklist.",
    expected: "Fresh seed shows 56 (No-Go). Auto-assign reaches 66; approve all reaches 86 (still No-Go); adding E12 & E13 reaches 98 (Go).",
    targetTab: "dashboard",
    buttonLabel: "Try it in Dashboard",
  },
  {
    num: 7,
    claim: "Assigns owners, records comments and logs activity.",
    steps: 'Open Compliance Matrix, click "Auto-assign owners", expand a row, post a comment, then open Activity.',
    expected: "Owners assign by category, comments show author and timestamp using the header Acting as member, and Activity records the latest 50 actions.",
    targetTab: "compliance",
    buttonLabel: "Try it in Compliance",
  },
  {
    num: 8,
    claim: "Tracks six submission stages and blocks submission while mandatory blockers remain.",
    steps: "Open Dashboard and view the horizontal workflow stepper before and after resolving mandatory gaps, approvals, and [NEEDS INPUT] markers.",
    expected: "Ready to Submit and Submitted stay locked with exact blocker reasons until zero mandatory gaps, all 5 Approved, and zero mandatory [NEEDS INPUT] markers remain.",
    targetTab: "dashboard",
    buttonLabel: "Try it in Dashboard",
  },
  {
    num: 9,
    claim: "Exports the compliance matrix as CSV and the proposal as a Word-compatible document.",
    steps: 'Open Proposal and click "Export Compliance CSV" and "Export Proposal (.doc)".',
    expected: "Downloads quoted, formula-safe CSV and HTML-escaped .doc files directly from the browser. Displays a warning beside export while [NEEDS INPUT] markers remain.",
    targetTab: "proposal",
    buttonLabel: "Try it in Proposal",
  },
  {
    num: 10,
    claim: 'Keeps working when AI is unavailable; "Improve with AI" is optional and fails safely.',
    steps: 'Open Proposal, draft sections, and click "Improve with AI" with no backend or GEMINI_API_KEY configured.',
    expected: 'Shows "AI unavailable. Your rule-based draft is kept." without blocking the workspace, deleting text, or showing stack traces.',
    targetTab: "proposal",
    buttonLabel: "Try it in Proposal",
  },
];

const HONEST_LIMITATIONS = [
  "Rule-based extraction relies on requirement keywords (must, shall, required, should, may, preferred) and may miss implied obligations.",
  "PDF files must be pasted as text or converted to .txt / .md before uploading (1 MB maximum).",
  "All workspace data stays in this browser under localStorage key bidready:v1 — there is no backend database or real-time multi-user sync.",
  "The demo company (Brightpath Labs) and its sample evidence records, including optional sample E12 and E13, are fictional.",
];

interface FeaturesViewProps {
  onTryTab: (tab: TabId) => void;
  onBackHome: () => void;
}

export function FeaturesView({ onTryTab, onBackHome }: FeaturesViewProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 hover:text-indigo-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to workspace
          </button>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            Verifiable Features
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Every capability listed below runs directly in this browser without login or external services. Pick any claim and click Try it to verify live.
          </p>
        </div>
      </div>

      <ol className="space-y-4">
        {FEATURE_CLAIMS.map((item) => (
          <li
            key={item.num}
            className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-3 min-w-0">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                    {item.num}
                  </span>
                  <h2 className="text-base font-semibold text-slate-900 leading-snug pt-0.5">
                    {item.claim}
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 pl-10 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      How to verify
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">
                      {item.steps}
                    </p>
                  </div>
                  <div>
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Expected result
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">
                      {item.expected}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onTryTab(item.targetTab)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 self-start lg:ml-4"
              >
                {item.buttonLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      <section className="rounded-xl border border-slate-200 bg-slate-100/70 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-slate-900">
          <Info className="h-4 w-4 text-slate-600 shrink-0" />
          <h2 className="text-base font-semibold">Honest limitations</h2>
        </div>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
          {HONEST_LIMITATIONS.map((limitation, idx) => (
            <li key={idx}>{limitation}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
