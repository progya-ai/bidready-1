import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileText, Upload } from "lucide-react";
import { SAMPLE_RFP_TEXT } from "../seed";
import type { Opportunity, OpportunityType } from "../types";
import { ConfirmDialog } from "./ConfirmDialog";

const MAX_FILE_BYTES = 1024 * 1024; // 1 MB

interface IntakeViewProps {
  opportunity: Opportunity;
  lastExtractionSummary?: string;
  onUpdateOpportunity: (patch: Partial<Opportunity>) => void;
  onExtract: (sourceText: string) => {
    total: number;
    mandatory: number;
    optional: number;
  };
}

export function IntakeView({
  opportunity,
  lastExtractionSummary,
  onUpdateOpportunity,
  onExtract,
}: IntakeViewProps) {
  const [text, setText] = useState(opportunity.sourceText);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const deadlineDateValue = (() => {
    if (!opportunity.deadlineISO) return "";
    const parsed = Date.parse(opportunity.deadlineISO);
    if (Number.isNaN(parsed)) return "";
    return new Date(parsed).toISOString().slice(0, 16);
  })();

  const handleLoadSample = () => {
    setText(SAMPLE_RFP_TEXT);
    setError(null);
    setNotice("Sample RFP loaded. Click Extract requirements to parse it.");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setNotice(null);

    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".txt") && !lowerName.endsWith(".md")) {
      setError("Only .txt and .md files are supported. For PDFs, paste the text directly.");
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError("File exceeds the 1 MB limit. Please upload a smaller .txt or .md file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      if (!content.trim()) {
        setError("The uploaded file is empty.");
        return;
      }
      setText(content);
      setNotice(`Loaded "${file.name}" (${Math.max(1, Math.round(file.size / 1024))} KB).`);
    };
    reader.onerror = () => {
      setError("Could not read the selected file.");
    };
    reader.readAsText(file);
  };

  const requestExtract = () => {
    setError(null);
    setNotice(null);
    if (!text.trim()) {
      setError("Please paste or upload RFP, grant, or tender text before extracting.");
      return;
    }
    setConfirmOpen(true);
  };

  const performExtract = () => {
    setConfirmOpen(false);
    const result = onExtract(text);
    setNotice(
      `Extracted ${result.total} requirements: ${result.mandatory} mandatory, ${result.optional} optional.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              RFP, Grant &amp; Tender Intake
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Paste source text or upload a .txt / .md file (up to 1 MB) to extract requirements and metadata deterministically.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              Load sample RFP
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload .txt / .md
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Upload RFP text or markdown file"
            />
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="rfp-source-textarea"
            className="block text-sm font-medium text-slate-700"
          >
            Source document text
          </label>
          <textarea
            id="rfp-source-textarea"
            rows={13}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste RFP, grant call, or tender text here..."
            className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50/40 p-3.5 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Last extraction:{" "}
            <span className="font-medium text-slate-800 tabular-nums">
              {lastExtractionSummary || "Not extracted yet"}
            </span>
          </p>
          <button
            type="button"
            onClick={requestExtract}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
          >
            Extract requirements
          </button>
        </div>
      </div>

      {/* Opportunity metadata editor */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Opportunity Details
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Parsed automatically from Title, Issuing Organisation, Submission Deadline, and Budget Ceiling lines. Edit any field directly.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="opp-title"
              className="block text-xs font-medium text-slate-700"
            >
              Title
            </label>
            <input
              id="opp-title"
              type="text"
              value={opportunity.title}
              onChange={(e) => onUpdateOpportunity({ title: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="opp-funder"
              className="block text-xs font-medium text-slate-700"
            >
              Issuing organisation / Funder
            </label>
            <input
              id="opp-funder"
              type="text"
              value={opportunity.funder}
              onChange={(e) => onUpdateOpportunity({ funder: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="opp-type"
              className="block text-xs font-medium text-slate-700"
            >
              Opportunity type
            </label>
            <select
              id="opp-type"
              value={opportunity.type}
              onChange={(e) =>
                onUpdateOpportunity({ type: e.target.value as OpportunityType })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="RFP">RFP</option>
              <option value="Grant">Grant</option>
              <option value="Tender">Tender</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="opp-budget"
              className="block text-xs font-medium text-slate-700"
            >
              Budget ceiling
            </label>
            <input
              id="opp-budget"
              type="text"
              value={opportunity.budgetCeiling}
              onChange={(e) =>
                onUpdateOpportunity({ budgetCeiling: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="opp-deadline"
              className="block text-xs font-medium text-slate-700"
            >
              Submission deadline (UTC)
            </label>
            <input
              id="opp-deadline"
              type="datetime-local"
              value={deadlineDateValue}
              onChange={(e) => {
                const raw = e.target.value;
                if (!raw) {
                  onUpdateOpportunity({ deadlineISO: "" });
                  return;
                }
                const iso = new Date(`${raw}:00Z`).toISOString();
                onUpdateOpportunity({ deadlineISO: iso });
              }}
              className="mt-1.5 w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Replace requirements and reset drafts?"
        description="Extracting from this document will replace the current requirements list, rematch against your Evidence Library, reset all five proposal section drafts, and move the workflow stage back to Compliance Review."
        confirmLabel="Extract & reset"
        destructive
        onConfirm={performExtract}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
