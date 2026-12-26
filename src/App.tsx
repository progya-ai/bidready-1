import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  FileInput,
  ClipboardCheck,
  Database,
  FileText,
  History,
  RotateCcw,
  CheckCircle2,
  BookOpen,
} from "lucide-react";
import {
  autoAssignOwners,
  calculateReadiness,
  computeSectionEvidenceSignature,
  extractRequirements,
  generateAllDrafts,
  generateSectionDraft,
  getNextEvidenceId,
  getSubmissionBlockers,
  matchRequirements,
  parseOpportunityMetadata,
} from "./engine";
import {
  SAMPLE_MISSING_EVIDENCE,
  TEAM_MEMBERS,
  createInitialSections,
} from "./seed";
import { appendActivity, buildFreshSeedState, loadState, saveState } from "./store";
import type { AppState, Opportunity, SectionStatus, Stage, TabId } from "./types";
import { DashboardView } from "./components/DashboardView";
import { IntakeView } from "./components/IntakeView";
import { ComplianceView } from "./components/ComplianceView";
import { EvidenceView } from "./components/EvidenceView";
import { ProposalView } from "./components/ProposalView";
import { ActivityView } from "./components/ActivityView";
import { FeaturesView } from "./components/FeaturesView";
import { ConfirmDialog } from "./components/ConfirmDialog";

const NAV_ITEMS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "intake", label: "Intake", icon: FileInput },
  { id: "compliance", label: "Compliance Matrix", icon: ClipboardCheck },
  { id: "evidence", label: "Evidence Library", icon: Database },
  { id: "proposal", label: "Proposal", icon: FileText },
  { id: "activity", label: "Activity", icon: History },
];

function getRouteFromPath(pathname: string): "workspace" | "features" {
  return pathname.replace(/\/+$/, "") === "/features" ? "features" : "workspace";
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [route, setRoute] = useState<"workspace" | "features">(() =>
    getRouteFromPath(window.location.pathname)
  );
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [focusedReqId, setFocusedReqId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromPath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = useCallback((nextPath: "/" | "/features", tab?: TabId) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    setRoute(getRouteFromPath(nextPath));
    if (tab) setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const readiness = useMemo(
    () => calculateReadiness(state.requirements, state.sections),
    [state.requirements, state.sections]
  );

  const blockers = useMemo(
    () => getSubmissionBlockers(state.requirements, state.sections),
    [state.requirements, state.sections]
  );

  const hasSampleMissingEvidence = useMemo(
    () =>
      SAMPLE_MISSING_EVIDENCE.every((sample) =>
        state.evidence.some((e) => e.id === sample.id)
      ),
    [state.evidence]
  );

  const handleActingAsChange = (actor: string) => {
    setState((prev) => ({
      ...prev,
      actingAs: actor,
      activity: appendActivity(
        prev.activity,
        actor,
        `Switched active team member to ${actor}.`
      ),
    }));
  };

  const handleResetDemo = () => {
    setResetConfirmOpen(false);
    const fresh = buildFreshSeedState();
    setState(fresh);
    setActiveTab("dashboard");
    setFocusedReqId(null);
    setToast("Demo workspace reset to fresh sample seed.");
  };

  const handleUpdateOpportunity = (patch: Partial<Opportunity>) => {
    setState((prev) => ({
      ...prev,
      opportunity: { ...prev.opportunity, ...patch },
    }));
  };

  const handleExtract = (sourceText: string) => {
    const meta = parseOpportunityMetadata(sourceText);
    const extracted = extractRequirements(sourceText);
    let result = { total: 0, mandatory: 0, optional: 0 };

    setState((prev) => {
      const matched = matchRequirements(extracted, prev.evidence);
      const mandatory = matched.filter((r) => r.mandatory).length;
      const optional = matched.length - mandatory;
      result = { total: matched.length, mandatory, optional };

      return {
        ...prev,
        opportunity: {
          ...prev.opportunity,
          title: meta.title,
          funder: meta.funder,
          deadlineISO: meta.deadlineISO,
          budgetCeiling: meta.budgetCeiling,
          sourceText,
          stage: "Compliance Review",
          submittedAt: undefined,
        },
        requirements: matched,
        sections: createInitialSections(),
        lastExtractionSummary: `${matched.length} requirements: ${mandatory} mandatory, ${optional} optional`,
        activity: appendActivity(
          prev.activity,
          prev.actingAs,
          `Extracted ${matched.length} requirements (${mandatory} mandatory, ${optional} optional) and reset drafts.`
        ),
      };
    });

    setToast(`Extracted ${result.total} requirements (${result.mandatory} mandatory, ${result.optional} optional).`);
    return result;
  };

  const rematchAndFlagSections = (
    prev: AppState,
    nextEvidence: AppState["evidence"],
    nextRequirementsBase: AppState["requirements"],
    activityMessage: string
  ): AppState => {
    const nextRequirements = matchRequirements(nextRequirementsBase, nextEvidence);
    // Mark drafted sections as outdated if their mapped evidence changed, while PRESERVING approval status.
    const nextSections = prev.sections.map((section) => {
      if (!section.content.trim()) return section;
      const nextSig = computeSectionEvidenceSignature(
        section,
        nextRequirements,
        nextEvidence
      );
      const changed = nextSig !== section.generatedSignature;
      return changed ? { ...section, outdated: true } : section;
    });

    return {
      ...prev,
      evidence: nextEvidence,
      requirements: nextRequirements,
      sections: nextSections,
      activity: appendActivity(prev.activity, prev.actingAs, activityMessage),
    };
  };

  const handleAddEvidence = (item: {
    title: string;
    detail: string;
    tags: string[];
  }) => {
    setState((prev) => {
      const id = getNextEvidenceId(prev.evidence);
      const nextEvidence = [
        ...prev.evidence,
        { id, title: item.title, detail: item.detail, tags: item.tags },
      ];
      return rematchAndFlagSections(
        prev,
        nextEvidence,
        prev.requirements,
        `Added evidence ${id} "${item.title}" and rematched requirements.`
      );
    });
    setToast("Evidence added. Requirements rematched and score updated.");
  };

  const handleUpdateEvidence = (
    id: string,
    item: { title: string; detail: string; tags: string[] }
  ) => {
    setState((prev) => {
      const nextEvidence = prev.evidence.map((ev) =>
        ev.id === id ? { ...ev, ...item } : ev
      );
      return rematchAndFlagSections(
        prev,
        nextEvidence,
        prev.requirements,
        `Updated evidence ${id} "${item.title}" and rematched requirements.`
      );
    });
    setToast(`Updated ${id}. Requirements rematched.`);
  };

  const handleDeleteEvidence = (id: string) => {
    setState((prev) => {
      const nextEvidence = prev.evidence.filter((ev) => ev.id !== id);
      const cleanedReqs = prev.requirements.map((req) => ({
        ...req,
        manualAttachedIds: (req.manualAttachedIds ?? []).filter((eid) => eid !== id),
        manualDetachedIds: (req.manualDetachedIds ?? []).filter((eid) => eid !== id),
      }));
      return rematchAndFlagSections(
        prev,
        nextEvidence,
        cleanedReqs,
        `Deleted evidence ${id} and rematched requirements.`
      );
    });
    setToast(`Deleted ${id}. Requirements rematched.`);
  };

  const handleAddSampleMissingEvidence = () => {
    setState((prev) => {
      const existingIds = new Set(prev.evidence.map((e) => e.id));
      const toAdd = SAMPLE_MISSING_EVIDENCE.filter((s) => !existingIds.has(s.id)).map(
        (s) => ({ ...s, tags: [...s.tags] })
      );
      if (toAdd.length === 0) return prev;
      const nextEvidence = [...prev.evidence, ...toAdd];
      return rematchAndFlagSections(
        prev,
        nextEvidence,
        prev.requirements,
        `Added sample evidence ${toAdd.map((e) => e.id).join(" & ")} (ISO 27001 and EU hosting).`
      );
    });
    setToast("Added sample E12 (ISO 27001) and E13 (EU hosting). Score updated.");
  };

  const handleAutoAssignOwners = () => {
    let count = 0;
    setState((prev) => {
      const res = autoAssignOwners(prev.requirements);
      count = res.assignedCount;
      return {
        ...prev,
        requirements: res.requirements,
        activity: appendActivity(
          prev.activity,
          prev.actingAs,
          count > 0
            ? `Auto-assigned owners to ${count} unassigned requirements.`
            : "Ran Auto-assign owners (all requirements already assigned)."
        ),
      };
    });
    setToast(
      count > 0
        ? `Assigned owners to ${count} requirements.`
        : "All requirements already have owners."
    );
  };

  const handleSetOwner = (reqId: string, owner: string) => {
    setState((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === reqId ? { ...r, owner } : r
      ),
      activity: appendActivity(
        prev.activity,
        prev.actingAs,
        `Set owner for ${reqId} to ${owner || "Unassigned"}.`
      ),
    }));
  };

  const handleToggleEvidence = (
    reqId: string,
    evidenceId: string,
    attach: boolean
  ) => {
    setState((prev) => {
      const nextReqsBase = prev.requirements.map((req) => {
        if (req.id !== reqId) return req;
        const manualAttached = new Set(req.manualAttachedIds ?? []);
        const manualDetached = new Set(req.manualDetachedIds ?? []);
        if (attach) {
          manualAttached.add(evidenceId);
          manualDetached.delete(evidenceId);
        } else {
          manualAttached.delete(evidenceId);
          manualDetached.add(evidenceId);
        }
        return {
          ...req,
          manualAttachedIds: Array.from(manualAttached),
          manualDetachedIds: Array.from(manualDetached),
        };
      });
      return rematchAndFlagSections(
        prev,
        prev.evidence,
        nextReqsBase,
        `${attach ? "Attached" : "Detached"} ${evidenceId} ${
          attach ? "to" : "from"
        } ${reqId}.`
      );
    });
  };

  const handleAddComment = (reqId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === reqId
          ? {
              ...r,
              comments: [
                ...r.comments,
                { author: prev.actingAs, text, at: new Date().toISOString() },
              ],
            }
          : r
      ),
      activity: appendActivity(
        prev.activity,
        prev.actingAs,
        `Commented on ${reqId}: "${text.slice(0, 60)}${text.length > 60 ? "..." : ""}"`
      ),
    }));
    setToast(`Comment posted on ${reqId}.`);
  };

  const handleGenerateAll = () => {
    setState((prev) => ({
      ...prev,
      sections: generateAllDrafts(
        prev.sections,
        prev.opportunity,
        prev.requirements,
        prev.evidence
      ),
      opportunity:
        prev.opportunity.stage === "Intake" ||
        prev.opportunity.stage === "Compliance Review"
          ? { ...prev.opportunity, stage: "Drafting" }
          : prev.opportunity,
      activity: appendActivity(
        prev.activity,
        prev.actingAs,
        "Generated rule-based drafts for all 5 proposal sections."
      ),
    }));
    setToast("Generated drafts for all 5 proposal sections.");
  };

  const handleRegenerateSection = (sectionId: string) => {
    setState((prev) => {
      const target = prev.sections.find((s) => s.id === sectionId);
      if (!target) return prev;
      const content = generateSectionDraft(
        target,
        prev.opportunity,
        prev.requirements,
        prev.evidence
      );
      const sig = computeSectionEvidenceSignature(
        target,
        prev.requirements,
        prev.evidence
      );
      return {
        ...prev,
        sections: prev.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                content,
                edited: false,
                outdated: false,
                generatedSignature: sig,
              }
            : s
        ),
        activity: appendActivity(
          prev.activity,
          prev.actingAs,
          `Regenerated section "${target.title}" from latest evidence.`
        ),
      };
    });
    setToast("Section regenerated with latest evidence citations.");
  };

  const handleUpdateSectionContent = (
    sectionId: string,
    content: string,
    isAi = false
  ) => {
    setState((prev) => {
      const target = prev.sections.find((s) => s.id === sectionId);
      if (!target) return prev;
      const wasApproved = target.status === "Approved";
      const nextStatus: SectionStatus = wasApproved ? "Draft" : target.status;

      return {
        ...prev,
        sections: prev.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                content,
                status: nextStatus,
                edited: true,
              }
            : s
        ),
        activity: isAi
          ? appendActivity(
              prev.activity,
              prev.actingAs,
              `Improved section "${target.title}" with AI.`
            )
          : wasApproved
            ? appendActivity(
                prev.activity,
                prev.actingAs,
                `Edited approved section "${target.title}" (returned to Draft).`
              )
            : prev.activity,
      };
    });
  };

  const handleUpdateSectionStatus = (
    sectionId: string,
    status: SectionStatus
  ) => {
    setState((prev) => {
      const target = prev.sections.find((s) => s.id === sectionId);
      if (!target) return prev;
      return {
        ...prev,
        sections: prev.sections.map((s) =>
          s.id === sectionId ? { ...s, status } : s
        ),
        activity: appendActivity(
          prev.activity,
          prev.actingAs,
          `Set "${target.title}" status to ${status}.`
        ),
      };
    });
  };

  const handleApproveAll = () => {
    setState((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => ({ ...s, status: "Approved" as const })),
      activity: appendActivity(
        prev.activity,
        prev.actingAs,
        "Approved all 5 proposal sections."
      ),
    }));
    setToast("All 5 proposal sections marked Approved.");
  };

  const handleRefreshDraftsAndApprove = () => {
    setState((prev) => {
      let refreshedCount = 0;
      const nextSections = prev.sections.map((section) => {
        const needsRefresh = section.outdated || !section.content.trim();
        if (needsRefresh) {
          refreshedCount += 1;
          return {
            ...section,
            content: generateSectionDraft(
              section,
              prev.opportunity,
              prev.requirements,
              prev.evidence
            ),
            edited: false,
            outdated: false,
            generatedSignature: computeSectionEvidenceSignature(
              section,
              prev.requirements,
              prev.evidence
            ),
            status: "Approved" as const,
          };
        }
        return { ...section, status: "Approved" as const };
      });
      return {
        ...prev,
        sections: nextSections,
        activity: appendActivity(
          prev.activity,
          prev.actingAs,
          `Refreshed ${refreshedCount} outdated/empty section(s) and approved all 5 sections.`
        ),
      };
    });
    setToast("Outdated drafts refreshed and all 5 sections approved.");
  };

  const handleSelectStage = (stage: Stage) => {
    setState((prev) => {
      const currentBlockers = getSubmissionBlockers(
        prev.requirements,
        prev.sections
      );
      if (
        (stage === "Ready to Submit" || stage === "Submitted") &&
        currentBlockers.length > 0
      ) {
        return prev;
      }
      const submittedAt =
        stage === "Submitted" ? new Date().toISOString() : prev.opportunity.submittedAt;
      return {
        ...prev,
        opportunity: {
          ...prev.opportunity,
          stage,
          submittedAt,
        },
        activity: appendActivity(
          prev.activity,
          prev.actingAs,
          stage === "Submitted"
            ? "Marked opportunity as Submitted (local tracking only)."
            : `Moved workflow stage to ${stage}.`
        ),
      };
    });
  };

  const handleLogExport = (format: string) => {
    setState((prev) => ({
      ...prev,
      activity: appendActivity(
        prev.activity,
        prev.actingAs,
        `Exported ${format}.`
      ),
    }));
    setToast(`Downloaded ${format}.`);
  };

  const handleJumpToRequirement = (reqId: string) => {
    setFocusedReqId(reqId);
    setActiveTab("compliance");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-hidden">
      {/* Deep Navy Header */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          {/* Left: Brand + Opportunity Name */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/", "dashboard")}
              className="font-display text-lg font-bold tracking-tight text-white hover:text-indigo-200 transition-colors whitespace-nowrap shrink-0"
            >
              BidReady
            </button>
            <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
              |
            </span>
            <span className="hidden max-w-[260px] truncate text-sm text-slate-300 sm:inline lg:max-w-[380px]">
              {state.opportunity.title}
            </span>
          </div>

          {/* Right: Features link, Acting as dropdown, Reset demo */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate(route === "features" ? "/" : "/features")
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {route === "features" ? "Workspace" : "Features"}
            </button>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="acting-as-select"
                className="hidden text-xs text-slate-400 md:inline whitespace-nowrap"
              >
                Acting as
              </label>
              <select
                id="acting-as-select"
                aria-label="Acting as team member"
                value={state.actingAs}
                onChange={(e) => handleActingAsChange(e.target.value)}
                className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-white focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 max-w-[165px]"
              >
                {TEAM_MEMBERS.map((member) => (
                  <option key={member.name} value={member.name}>
                    {member.name} ({member.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset demo
            </button>
          </div>
        </div>
      </header>

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-40 flex max-w-sm items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {route === "features" ? (
        <main>
          <FeaturesView
            onTryTab={(tab) => navigate("/", tab)}
            onBackHome={() => navigate("/")}
          />
        </main>
      ) : (
        <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
          {/* Top tabs on mobile / Left sidebar on desktop */}
          <nav
            aria-label="Workspace navigation"
            className="w-full border-b border-slate-200 bg-white lg:min-h-[calc(100vh-57px)] lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r"
          >
            <div className="flex overflow-x-auto px-2 py-2 gap-1 lg:flex-col lg:p-4 lg:gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 lg:w-full ${
                      active
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="hidden lg:block lg:mt-6 lg:border-t lg:border-slate-200 lg:pt-4">
                <button
                  type="button"
                  onClick={() => navigate("/features")}
                  className="inline-flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span>Feature verification (/features)</span>
                </button>
              </div>
            </div>
          </nav>

          {/* Main viewport */}
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            {activeTab === "dashboard" && (
              <DashboardView
                opportunity={state.opportunity}
                requirements={state.requirements}
                sections={state.sections}
                readiness={readiness}
                blockers={blockers}
                hasSampleMissingEvidence={hasSampleMissingEvidence}
                onSelectStage={handleSelectStage}
                onJumpToRequirement={handleJumpToRequirement}
                onNavigateTab={setActiveTab}
                onAutoAssignOwners={handleAutoAssignOwners}
                onGenerateDrafts={handleGenerateAll}
                onAddMissingEvidence={handleAddSampleMissingEvidence}
                onApproveAll={handleApproveAll}
                onRefreshDraftsAndApprove={handleRefreshDraftsAndApprove}
              />
            )}

            {activeTab === "intake" && (
              <IntakeView
                opportunity={state.opportunity}
                lastExtractionSummary={state.lastExtractionSummary}
                onUpdateOpportunity={handleUpdateOpportunity}
                onExtract={handleExtract}
              />
            )}

            {activeTab === "compliance" && (
              <ComplianceView
                requirements={state.requirements}
                evidence={state.evidence}
                actingAs={state.actingAs}
                focusedRequirementId={focusedReqId}
                onClearFocus={() => setFocusedReqId(null)}
                onAutoAssignOwners={handleAutoAssignOwners}
                onSetOwner={handleSetOwner}
                onToggleEvidence={handleToggleEvidence}
                onAddComment={handleAddComment}
              />
            )}

            {activeTab === "evidence" && (
              <EvidenceView
                evidence={state.evidence}
                hasSampleMissingEvidence={hasSampleMissingEvidence}
                onAddEvidence={handleAddEvidence}
                onUpdateEvidence={handleUpdateEvidence}
                onDeleteEvidence={handleDeleteEvidence}
                onAddSampleMissingEvidence={handleAddSampleMissingEvidence}
              />
            )}

            {activeTab === "proposal" && (
              <ProposalView
                opportunity={state.opportunity}
                requirements={state.requirements}
                evidence={state.evidence}
                sections={state.sections}
                readiness={readiness}
                onGenerateAll={handleGenerateAll}
                onRegenerateSection={handleRegenerateSection}
                onUpdateSectionContent={handleUpdateSectionContent}
                onUpdateSectionStatus={handleUpdateSectionStatus}
                onApproveAll={handleApproveAll}
                onLogExport={handleLogExport}
              />
            )}

            {activeTab === "activity" && <ActivityView activity={state.activity} />}
          </main>
        </div>
      )}

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset demo workspace?"
        description="This restores the original Northbridge City Council sample RFP, the 11 fictional Brightpath Labs evidence items, cleared owners, and fresh drafts."
        confirmLabel="Reset demo"
        destructive
        onConfirm={handleResetDemo}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
