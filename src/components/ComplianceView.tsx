import { Fragment, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Search,
  AlertCircle,
  UserCheck,
  Paperclip,
} from "lucide-react";
import { TEAM_MEMBERS } from "../seed";
import type { Evidence, Requirement } from "../types";

type ComplianceFilter = "all" | "mandatory" | "gaps";

interface ComplianceViewProps {
  requirements: Requirement[];
  evidence: Evidence[];
  actingAs: string;
  focusedRequirementId: string | null;
  onClearFocus: () => void;
  onAutoAssignOwners: () => void;
  onSetOwner: (reqId: string, owner: string) => void;
  onToggleEvidence: (reqId: string, evidenceId: string, attach: boolean) => void;
  onAddComment: (reqId: string, text: string) => void;
}

export function ComplianceView({
  requirements,
  evidence,
  actingAs,
  focusedRequirementId,
  onClearFocus,
  onAutoAssignOwners,
  onSetOwner,
  onToggleEvidence,
  onAddComment,
}: ComplianceViewProps) {
  const [filter, setFilter] = useState<ComplianceFilter>("all");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (focusedRequirementId) {
      setFilter("all");
      setSearch("");
      setExpandedId(focusedRequirementId);
      const timer = window.setTimeout(() => {
        const el = document.getElementById(`req-row-${focusedRequirementId}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
      onClearFocus();
      return () => window.clearTimeout(timer);
    }
  }, [focusedRequirementId, onClearFocus]);

  const counts = useMemo(() => {
    const mandatory = requirements.filter((r) => r.mandatory).length;
    const gaps = requirements.filter((r) => r.status === "Gap").length;
    return { all: requirements.length, mandatory, gaps };
  }, [requirements]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requirements.filter((req) => {
      if (filter === "mandatory" && !req.mandatory) return false;
      if (filter === "gaps" && req.status !== "Gap") return false;
      if (!q) return true;
      return (
        req.id.toLowerCase().includes(q) ||
        req.text.toLowerCase().includes(q) ||
        req.category.toLowerCase().includes(q) ||
        req.owner.toLowerCase().includes(q) ||
        req.evidenceIds.some((id) => id.toLowerCase().includes(q))
      );
    });
  }, [requirements, filter, search]);

  const handleCommentSubmit = (reqId: string) => {
    const text = (commentDrafts[reqId] ?? "").trim();
    if (!text) return;
    onAddComment(reqId, text);
    setCommentDrafts((prev) => ({ ...prev, [reqId]: "" }));
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Compliance Matrix
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Inspect every extracted requirement, attach or detach evidence manually, assign owners, and add review comments.
            </p>
          </div>
          <button
            type="button"
            onClick={onAutoAssignOwners}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Auto-assign owners
          </button>
        </div>

        {/* Filter bar + search */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Filter requirements"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start"
          >
            {(
              [
                { id: "all", label: `All (${counts.all})` },
                { id: "mandatory", label: `Mandatory (${counts.mandatory})` },
                { id: "gaps", label: `Gaps (${counts.gaps})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  filter === tab.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search requirements, IDs, owners..."
              aria-label="Search compliance matrix"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Table */}
        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3 w-16">ID</th>
                <th className="px-4 py-3">Requirement</th>
                <th className="px-4 py-3 w-28">Priority</th>
                <th className="px-4 py-3 w-32">Category</th>
                <th className="px-4 py-3 w-28">Status</th>
                <th className="px-4 py-3 w-28">Evidence</th>
                <th className="px-4 py-3 w-40">Owner</th>
                <th className="px-4 py-3 w-14 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No requirements match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((req) => {
                  const isExpanded = expandedId === req.id;
                  return (
                    <Fragment key={req.id}>
                      <tr
                        id={`req-row-${req.id}`}
                        className={`transition-colors ${
                          isExpanded ? "bg-indigo-50/40" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                          {req.id}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : req.id)
                            }
                            className="text-left text-sm text-slate-800 hover:text-indigo-700"
                          >
                            {req.text}
                          </button>
                          {req.comments.length > 0 && (
                            <span className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                              <MessageSquare className="h-3 w-3" />
                              {req.comments.length}{" "}
                              {req.comments.length === 1 ? "comment" : "comments"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-700">
                          {req.mandatory ? "Mandatory" : "Optional"}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {req.category}
                        </td>
                        <td className="px-4 py-3">
                          {req.status === "Covered" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
                              <CheckCircle2 className="h-3 w-3" />
                              Covered
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800 whitespace-nowrap">
                              <AlertCircle className="h-3 w-3" />
                              Gap
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">
                          {req.evidenceIds.length > 0
                            ? req.evidenceIds.join(", ")
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Owner for ${req.id}`}
                            value={req.owner}
                            onChange={(e) => onSetOwner(req.id, e.target.value)}
                            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          >
                            <option value="">Unassigned</option>
                            {TEAM_MEMBERS.map((member) => (
                              <option key={member.name} value={member.name}>
                                {member.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : req.id)
                            }
                            aria-expanded={isExpanded}
                            aria-label={
                              isExpanded
                                ? `Collapse ${req.id}`
                                : `Expand ${req.id}`
                            }
                            className="inline-flex rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={8} className="px-5 py-5">
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                              {/* Evidence attach/detach */}
                              <div className="space-y-4">
                                <div>
                                  <h3 className="text-xs font-semibold text-slate-700">
                                    Source requirement text
                                  </h3>
                                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                                    {req.text}
                                  </p>
                                </div>

                                <div>
                                  <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                    <Paperclip className="h-3.5 w-3.5" />
                                    Attach or detach evidence (manual choices persist across re-matching)
                                  </h3>
                                  {evidence.length === 0 ? (
                                    <p className="mt-2 text-xs text-slate-500">
                                      No evidence items in library yet.
                                    </p>
                                  ) : (
                                    <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                                      {evidence.map((ev) => {
                                        const attached = req.evidenceIds.includes(
                                          ev.id
                                        );
                                        return (
                                          <label
                                            key={ev.id}
                                            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                                              attached
                                                ? "border-indigo-200 bg-indigo-50/60"
                                                : "border-slate-200 bg-white hover:bg-slate-50"
                                            }`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={attached}
                                              onChange={(e) =>
                                                onToggleEvidence(
                                                  req.id,
                                                  ev.id,
                                                  e.target.checked
                                                )
                                              }
                                              className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                            />
                                            <span className="min-w-0">
                                              <span className="font-mono font-semibold text-slate-900">
                                                {ev.id}
                                              </span>{" "}
                                              <span className="font-medium text-slate-800">
                                                {ev.title}
                                              </span>
                                              <span className="block text-slate-500">
                                                {ev.detail}
                                              </span>
                                            </span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Comments thread */}
                              <div className="flex flex-col justify-between gap-4">
                                <div>
                                  <h3 className="text-xs font-semibold text-slate-700">
                                    Review comments ({req.comments.length})
                                  </h3>
                                  {req.comments.length === 0 ? (
                                    <p className="mt-2 text-xs text-slate-500">
                                      No comments yet on {req.id}. Add a note below as {actingAs}.
                                    </p>
                                  ) : (
                                    <ul className="mt-2 space-y-2">
                                      {req.comments.map((comment, idx) => (
                                        <li
                                          key={idx}
                                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                                        >
                                          <div className="flex items-center justify-between gap-2 text-slate-500">
                                            <span className="font-semibold text-slate-800">
                                              {comment.author}
                                            </span>
                                            <span className="font-mono text-[11px] tabular-nums">
                                              {new Date(comment.at).toLocaleString()}
                                            </span>
                                          </div>
                                          <p className="mt-1 text-slate-700 leading-relaxed">
                                            {comment.text}
                                          </p>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    handleCommentSubmit(req.id);
                                  }}
                                  className="flex gap-2"
                                >
                                  <input
                                    type="text"
                                    value={commentDrafts[req.id] ?? ""}
                                    onChange={(e) =>
                                      setCommentDrafts((prev) => ({
                                        ...prev,
                                        [req.id]: e.target.value,
                                      }))
                                    }
                                    placeholder={`Comment as ${actingAs}...`}
                                    aria-label={`Add comment for ${req.id}`}
                                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                  />
                                  <button
                                    type="submit"
                                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                                  >
                                    Post
                                  </button>
                                </form>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
