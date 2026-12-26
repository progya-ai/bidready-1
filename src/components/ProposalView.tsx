import { useState } from "react";
import {
  AlertTriangle,
  CheckCheck,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  buildCsvExport,
  buildDocExport,
  getMandatoryNeedsInputIds,
  getSectionRequirements,
  hasAnyNeedsInput,
  triggerBlobDownload,
} from "../engine";
import { improveSectionWithAI } from "../ai";
import type {
  Evidence,
  Opportunity,
  ReadinessBreakdown,
  Requirement,
  Section,
  SectionStatus,
} from "../types";
import { ConfirmDialog } from "./ConfirmDialog";

interface ProposalViewProps {
  opportunity: Opportunity;
  requirements: Requirement[];
  evidence: Evidence[];
  sections: Section[];
  readiness: ReadinessBreakdown;
  onGenerateAll: (force: boolean) => void;
  onRegenerateSection: (sectionId: string) => void;
  onUpdateSectionContent: (sectionId: string, content: string, isAi?: boolean) => void;
  onUpdateSectionStatus: (sectionId: string, status: SectionStatus) => void;
  onApproveAll: () => void;
  onLogExport: (format: string) => void;
}

export function ProposalView({
  opportunity,
  requirements,
  evidence,
  sections,
  readiness,
  onGenerateAll,
  onRegenerateSection,
  onUpdateSectionContent,
  onUpdateSectionStatus,
  onApproveAll,
  onLogExport,
}: ProposalViewProps) {
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [confirmRegenAll, setConfirmRegenAll] = useState(false);
  const [confirmRegenSectionId, setConfirmRegenSectionId] = useState<string | null>(null);

  const anyNeedsInput = hasAnyNeedsInput(sections);
  const anyEdited = sections.some((s) => s.edited);

  const handleGenerateAllClick = () => {
    if (anyEdited) {
      setConfirmRegenAll(true);
    } else {
      onGenerateAll(true);
    }
  };

  const handleRegenerateSingle = (section: Section) => {
    if (section.edited) {
      setConfirmRegenSectionId(section.id);
    } else {
      onRegenerateSection(section.id);
    }
  };

  const handleImproveWithAI = async (section: Section) => {
    if (!section.content.trim()) {
      setAiNotice((prev) => ({
        ...prev,
        [section.id]: {
          ok: false,
          text: "Generate a rule-based draft first before improving with AI.",
        },
      }));
      return;
    }

    setAiLoadingId(section.id);
    setAiNotice((prev) => {
      const next = { ...prev };
      delete next[section.id];
      return next;
    });

    const sectionReqs = getSectionRequirements(section, requirements);
    const attachedIds = new Set(sectionReqs.flatMap((r) => r.evidenceIds));
    const sectionEvidence = evidence.filter((e) => attachedIds.has(e.id));

    const result = await improveSectionWithAI({
      sectionTitle: section.title,
      draft: section.content,
      requirements: sectionReqs,
      evidence: sectionEvidence,
    });

    setAiLoadingId(null);

    if (result.ok && result.draft) {
      onUpdateSectionContent(section.id, result.draft, true);
      setAiNotice((prev) => ({
        ...prev,
        [section.id]: {
          ok: true,
          text: "Draft refined with AI using only attached evidence.",
        },
      }));
    } else {
      setAiNotice((prev) => ({
        ...prev,
        [section.id]: {
          ok: false,
          text: result.message || "AI unavailable. Your rule-based draft is kept.",
        },
      }));
    }
  };

  const handleExportCsv = () => {
    const csv = buildCsvExport(requirements);
    triggerBlobDownload(
      csv,
      `${opportunity.id || "bidready"}-compliance-matrix.csv`,
      "text/csv;charset=utf-8;"
    );
    onLogExport("CSV compliance matrix");
  };

  const handleExportDoc = () => {
    const doc = buildDocExport(
      opportunity,
      sections,
      requirements,
      evidence,
      readiness
    );
    triggerBlobDownload(
      doc,
      `${opportunity.id || "bidready"}-proposal.doc`,
      "application/msword"
    );
    onLogExport("Word proposal document (.doc)");
  };

  const confirmSingleSection = sections.find((s) => s.id === confirmRegenSectionId) ?? null;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Proposal Drafts &amp; Exports
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              All five sections draft deterministically from matched evidence with [E#] citations. Editing an Approved section returns it to Draft.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleGenerateAllClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              Generate all drafts
            </button>
            <button
              type="button"
              onClick={onApproveAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Approve all
            </button>
          </div>
        </div>

        {/* Exports row */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export Compliance CSV
            </button>
            <button
              type="button"
              onClick={handleExportDoc}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export Proposal (.doc)
            </button>
          </div>

          {anyNeedsInput && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              Draft still contains [NEEDS INPUT] markers.
            </p>
          )}
        </div>
      </div>

      {/* Section editors */}
      <div className="space-y-5">
        {sections.map((section, idx) => {
          const mandatoryMarkers = getMandatoryNeedsInputIds(section, requirements);
          const hasMandatoryWarning = mandatoryMarkers.length > 0;
          const notice = aiNotice[section.id];
          const isLoading = aiLoadingId === section.id;

          return (
            <article
              key={section.id}
              className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {idx + 1}. {section.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Categories: {section.categories.join(", ")}
                    {section.edited ? " · Manually edited" : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label htmlFor={`status-${section.id}`} className="sr-only">
                    Status for {section.title}
                  </label>
                  <select
                    id={`status-${section.id}`}
                    value={section.status}
                    onChange={(e) =>
                      onUpdateSectionStatus(
                        section.id,
                        e.target.value as SectionStatus
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      section.status === "Approved"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : section.status === "In review"
                          ? "border-amber-300 bg-amber-50 text-amber-800"
                          : "border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    <option value="Draft">Draft</option>
                    <option value="In review">In review</option>
                    <option value="Approved">Approved</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleRegenerateSingle(section)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regenerate
                  </button>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleImproveWithAI(section)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
                  >
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {isLoading ? "Improving..." : "Improve with AI"}
                  </button>
                </div>
              </div>

              {section.outdated && (
                <div className="mt-4 flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs font-medium text-amber-900">
                    Evidence changed since this section was drafted. Approval is preserved — click Regenerate to pull in updated [E#] citations.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleRegenerateSingle(section)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Regenerate
                  </button>
                </div>
              )}

              {hasMandatoryWarning && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    Warning: this section contains unresolved mandatory{" "}
                    <span className="font-mono">[NEEDS INPUT]</span>{" "}
                    {mandatoryMarkers.length === 1 ? "marker" : "markers"} for{" "}
                    <span className="font-mono font-semibold">
                      {mandatoryMarkers.join(", ")}
                    </span>
                    . Submission remains locked until resolved and regenerated.
                  </span>
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className={`mt-4 rounded-lg border px-4 py-2.5 text-xs font-medium ${
                    notice.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                  }`}
                >
                  {notice.text}
                </div>
              )}

              <div className="mt-4">
                <label htmlFor={`draft-${section.id}`} className="sr-only">
                  Draft text for {section.title}
                </label>
                <textarea
                  id={`draft-${section.id}`}
                  rows={8}
                  value={section.content}
                  onChange={(e) =>
                    onUpdateSectionContent(section.id, e.target.value, false)
                  }
                  placeholder='Click "Generate all drafts" or "Regenerate" to draft this section from matched evidence.'
                  className="w-full rounded-lg border border-slate-300 bg-slate-50/40 p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </article>
          );
        })}
      </div>

      <ConfirmDialog
        open={confirmRegenAll}
        title="Regenerate over edited drafts?"
        description="One or more sections have been manually edited. Regenerating all drafts will replace their text with freshly generated rule-based drafts from your current evidence library."
        confirmLabel="Regenerate all"
        destructive
        onConfirm={() => {
          setConfirmRegenAll(false);
          onGenerateAll(true);
        }}
        onCancel={() => setConfirmRegenAll(false)}
      />

      <ConfirmDialog
        open={confirmSingleSection !== null}
        title={
          confirmSingleSection
            ? `Regenerate "${confirmSingleSection.title}"?`
            : "Regenerate section?"
        }
        description="This section has manual edits. Regenerating will replace its content with a fresh rule-based draft using the latest attached evidence."
        confirmLabel="Regenerate"
        destructive
        onConfirm={() => {
          if (confirmSingleSection) onRegenerateSection(confirmSingleSection.id);
          setConfirmRegenSectionId(null);
        }}
        onCancel={() => setConfirmRegenSectionId(null)}
      />
    </div>
  );
}
