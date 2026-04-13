"use client";

import type { RawDerivedObject, Thread, Participant } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getAuthorBadgeClass, getAuthorLabel } from "@/lib/author-colors";
import { formatShortDate } from "@/lib/format";

interface DerivedObjectsBarProps {
  derivedObjects: RawDerivedObject[];
  threads: Thread[];
  participants: Participant[];
  onThreadClick: (threadId: string) => void;
  onClose: () => void;
}

export function DerivedObjectsBar({
  derivedObjects,
  threads,
  onThreadClick,
  onClose,
}: DerivedObjectsBarProps) {
  return (
    <div className="flex-shrink-0 border-t border-border bg-stone-50/50 shadow-[0_-2px_8px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between px-6 py-2.5 border-b border-border/50">
        <div className="flex items-center gap-3">
          <h2 className="text-[13px] font-semibold tracking-tight">Derived Insights</h2>
          <span className="text-[11px] text-muted-foreground">
            Higher-order objects synthesized from discussion
          </span>
        </div>
        <button
          onClick={onClose}
          className="w-6 h-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 px-6 py-4 max-h-[320px] overflow-y-auto">
        {derivedObjects.map((obj) => (
          <DerivedCard key={obj.id} obj={obj} threads={threads} onThreadClick={onThreadClick} />
        ))}
      </div>
    </div>
  );
}

function DerivedCard({
  obj,
  threads,
  onThreadClick,
}: {
  obj: RawDerivedObject;
  threads: Thread[];
  onThreadClick: (threadId: string) => void;
}) {
  const config = {
    synthesized_issue: {
      label: "Synthesized Issue",
      icon: "\u26A0",
      color: "bg-violet-50 text-violet-700 border-violet-200",
      accent: "border-l-violet-400",
    },
    follow_up_task: {
      label: "Follow-up Task",
      icon: "\u2713",
      color: "bg-blue-50 text-blue-700 border-blue-200",
      accent: "border-l-blue-400",
    },
    decision_record: {
      label: "Decision Record",
      icon: "\u2714",
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      accent: "border-l-emerald-400",
    },
  }[obj.type];

  const statusStyle = {
    open: "bg-amber-50 text-amber-700 border-amber-200",
    accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
    "partially-resolved": "bg-orange-50 text-orange-700 border-orange-200",
  }[obj.status] ?? "bg-muted text-muted-foreground border-border";

  const body = obj.summary || obj.description || obj.decision || "";

  return (
    <div
      className={cn(
        "border border-border rounded-lg bg-white p-4 border-l-[3px] flex flex-col",
        config.accent,
      )}
    >
      {/* Header badges */}
      <div className="flex items-center gap-1.5 mb-2 flex-wrap">
        <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full border", config.color)}>
          {config.label}
        </span>
        <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full border", statusStyle)}>
          {obj.status.replace("-", " ")}
        </span>
        {obj.priority && (
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
            {obj.priority} priority
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="text-[13px] font-semibold leading-snug mb-2">{obj.title}</h3>

      {/* Body */}
      <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-4 mb-3">
        {body}
      </p>

      {/* Resolution */}
      {obj.resolution && (
        <div className="mb-3 p-2.5 bg-emerald-50/50 rounded-md text-[11px] text-foreground/80 border border-emerald-100">
          <span className="font-semibold text-emerald-700">Resolution: </span>
          <span className="line-clamp-3">{obj.resolution}</span>
        </div>
      )}

      {/* Decision timeline */}
      {obj.key_timestamps && (
        <div className="mb-3 space-y-1.5">
          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Timeline
          </span>
          {Object.entries(obj.key_timestamps).map(([label, ts]) => (
            <div key={label} className="flex items-center gap-2 text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
              <span className="text-muted-foreground font-medium tabular-nums w-14 flex-shrink-0">
                {formatShortDate(ts)}
              </span>
              <span className="text-foreground/70 capitalize">
                {label.replace(/_/g, " ")}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Participants */}
      {obj.participants && (
        <div className="flex items-center gap-1 mb-2 flex-wrap">
          {obj.participants.map((p) => (
            <span
              key={p}
              className={cn("text-[10px] px-1.5 py-0.5 rounded-[4px] border", getAuthorBadgeClass(p))}
            >
              {getAuthorLabel(p)}
            </span>
          ))}
        </div>
      )}

      {/* Provenance */}
      <div className="mt-auto pt-2 border-t border-border/40">
        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          Source threads
        </span>
        <div className="flex flex-wrap gap-1 mt-1.5">
          {obj.source_threads.map((tid) => {
            const thread = threads.find((t) => t.id === tid);
            return (
              <button
                key={tid}
                onClick={() => onThreadClick(tid)}
                className="text-[10px] px-2 py-0.5 rounded-md bg-muted hover:bg-accent text-foreground/70 hover:text-foreground transition-colors font-medium"
              >
                {tid.replace("thread-", "#")}
                {thread && (
                  <span className="ml-0.5 text-muted-foreground font-normal">
                    ({thread.commentCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {obj.source_comments && (
          <p className="text-[10px] text-muted-foreground mt-1">
            Key comments: {obj.source_comments.join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}
