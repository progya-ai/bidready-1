import { Clock } from "lucide-react";
import type { Activity } from "../types";

interface ActivityViewProps {
  activity: Activity[];
}

export function ActivityView({ activity }: ActivityViewProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Activity Log
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Showing the latest {activity.length} of up to 50 actions recorded in this browser.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          This is a single-browser demo with switchable team members (no backend database or real-time multi-user sync). Switch the active member using the &ldquo;Acting as&rdquo; dropdown in the header.
        </div>

        {activity.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">No activity recorded yet.</p>
        ) : (
          <ol className="mt-5 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {activity.map((entry, idx) => (
              <li
                key={`${entry.at}-${idx}`}
                className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-slate-900">
                    {entry.actor}
                  </span>{" "}
                  <span className="text-slate-700">{entry.action}</span>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums shrink-0">
                  <Clock className="h-3 w-3" />
                  {new Date(entry.at).toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
