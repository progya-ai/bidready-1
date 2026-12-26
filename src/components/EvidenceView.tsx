import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2, Check, X, Sparkles } from "lucide-react";
import type { Evidence } from "../types";
import { ConfirmDialog } from "./ConfirmDialog";

interface EvidenceViewProps {
  evidence: Evidence[];
  hasSampleMissingEvidence: boolean;
  onAddEvidence: (item: { title: string; detail: string; tags: string[] }) => void;
  onUpdateEvidence: (
    id: string,
    item: { title: string; detail: string; tags: string[] }
  ) => void;
  onDeleteEvidence: (id: string) => void;
  onAddSampleMissingEvidence: () => void;
}

function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

export function EvidenceView({
  evidence,
  hasSampleMissingEvidence,
  onAddEvidence,
  onUpdateEvidence,
  onDeleteEvidence,
  onAddSampleMissingEvidence,
}: EvidenceViewProps) {
  const [search, setSearch] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [newTags, setNewTags] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDetail, setEditDetail] = useState("");
  const [editTags, setEditTags] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Evidence | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return evidence;
    return evidence.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [evidence, search]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!newTitle.trim() || !newDetail.trim()) {
      setFormError("Please enter both a title and evidence detail.");
      return;
    }
    onAddEvidence({
      title: newTitle.trim(),
      detail: newDetail.trim(),
      tags: parseTags(newTags),
    });
    setNewTitle("");
    setNewDetail("");
    setNewTags("");
  };

  const startEdit = (item: Evidence) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDetail(item.detail);
    setEditTags(item.tags.join(", "));
  };

  const saveEdit = (id: string) => {
    if (!editTitle.trim() || !editDetail.trim()) return;
    onUpdateEvidence(id, {
      title: editTitle.trim(),
      detail: editDetail.trim(),
      tags: parseTags(editTags),
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Evidence Library
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Brightpath Labs (Sample data — fictional demo company). Adding, editing, or deleting evidence immediately rematches requirements and updates the readiness score.
            </p>
          </div>
          <button
            type="button"
            disabled={hasSampleMissingEvidence}
            onClick={onAddSampleMissingEvidence}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {hasSampleMissingEvidence
              ? "Sample E12 & E13 added"
              : "Add sample ISO 27001 and EU hosting evidence"}
          </button>
        </div>

        {/* Add form */}
        <form
          onSubmit={handleAddSubmit}
          className="mt-6 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Add new evidence item
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ev-new-title"
                className="block text-xs font-medium text-slate-700"
              >
                Title
              </label>
              <input
                id="ev-new-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Multilingual UI framework"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor="ev-new-tags"
                className="block text-xs font-medium text-slate-700"
              >
                Match tags (comma-separated phrases)
              </label>
              <input
                id="ev-new-tags"
                type="text"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="e.g. multilingual, i18n"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="ev-new-detail"
                className="block text-xs font-medium text-slate-700"
              >
                Evidence detail
              </label>
              <textarea
                id="ev-new-detail"
                rows={2}
                value={newDetail}
                onChange={(e) => setNewDetail(e.target.value)}
                placeholder="Factual statement cited in proposal drafts..."
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {formError && (
            <p className="mt-2 text-xs font-medium text-rose-700">{formError}</p>
          )}

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add evidence
            </button>
          </div>
        </form>

        {/* Search + count */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-medium text-slate-600 tabular-nums">
            Showing {filtered.length} of {evidence.length} items · Sample data
          </p>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search evidence or tags..."
              aria-label="Search evidence library"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* List */}
        <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200">
          {filtered.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-slate-500">
              No evidence items match your search.
            </li>
          ) : (
            filtered.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <li key={item.id} className="p-4 hover:bg-slate-50/70">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor={`edit-title-${item.id}`}
                            className="block text-xs font-medium text-slate-700"
                          >
                            Title
                          </label>
                          <input
                            id={`edit-title-${item.id}`}
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`edit-tags-${item.id}`}
                            className="block text-xs font-medium text-slate-700"
                          >
                            Tags (comma-separated)
                          </label>
                          <input
                            id={`edit-tags-${item.id}`}
                            type="text"
                            value={editTags}
                            onChange={(e) => setEditTags(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`edit-detail-${item.id}`}
                            className="block text-xs font-medium text-slate-700"
                          >
                            Detail
                          </label>
                          <textarea
                            id={`edit-detail-${item.id}`}
                            rows={2}
                            value={editDetail}
                            onChange={(e) => setEditDetail(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-mono text-xs font-semibold text-indigo-700">
                            {item.id}
                          </span>
                          <h3 className="text-sm font-semibold text-slate-900">
                            {item.title}
                          </h3>
                          {item.sample && (
                            <span className="text-xs font-medium text-amber-700">
                              · Sample record
                            </span>
                          )}
                        </div>
                        <p className="text-sm leading-relaxed text-slate-700">
                          {item.detail}
                        </p>
                        <p className="text-xs text-slate-500">
                          Match tags:{" "}
                          <span className="font-mono text-slate-700">
                            {item.tags.length > 0 ? item.tags.join(", ") : "None"}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label={`Edit ${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })
          )}
        </ul>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget ? `Delete evidence ${deleteTarget.id}?` : "Delete evidence?"}
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will be removed from the library. Affected requirements will be rematched immediately and the readiness score will update.`
            : ""
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleteTarget) onDeleteEvidence(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
