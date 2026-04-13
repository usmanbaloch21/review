"use client";

import { useState } from "react";
import type { Thread, Participant } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  getAuthorAvatarClass,
  getAuthorInitials,
  getAuthorLabel,
  getAuthorBadgeClass,
} from "@/lib/author-colors";
import { formatTimestamp, formatRelativeTime } from "@/lib/format";

interface DiscussionPanelProps {
  threads: Thread[];
  allThreads: Thread[];
  participants: Participant[];
  selectedSectionId: string | null;
  statusFilter: "all" | "resolved" | "unresolved";
  authorFilter: string | null;
  onStatusFilterChange: (f: "all" | "resolved" | "unresolved") => void;
  onAuthorFilterChange: (a: string | null) => void;
  onThreadClick: (threadId: string) => void;
  onClearSection: () => void;
}

export function DiscussionPanel({
  threads,
  allThreads,
  participants,
  selectedSectionId,
  statusFilter,
  authorFilter,
  onStatusFilterChange,
  onAuthorFilterChange,
  onThreadClick,
  onClearSection,
}: DiscussionPanelProps) {
  // Separate general and anchored threads
  const generalThreads = threads.filter((t) => t.anchorLine === null);
  const anchoredThreads = threads.filter((t) => t.anchorLine !== null);

  return (
    <div className="flex flex-col h-full">
      {/* Panel header */}
      <div className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm border-b border-border px-4 py-3">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[13px] font-semibold tracking-tight">Discussion</h2>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {threads.length} thread{threads.length !== 1 ? "s" : ""}
            {" \u00b7 "}
            {threads.reduce((s, t) => s + t.commentCount, 0)} comments
          </span>
        </div>

        {selectedSectionId && (
          <div className="flex items-center gap-2 mb-2.5 px-2 py-1.5 bg-blue-50 rounded-md border border-blue-100">
            <span className="text-[11px] text-blue-700">Showing threads for selected section</span>
            <button
              onClick={onClearSection}
              className="ml-auto text-[11px] text-blue-600 hover:text-blue-800 font-medium"
            >
              Show all
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="flex items-center gap-1.5">
          {(["all", "unresolved", "resolved"] as const).map((f) => {
            const count =
              f === "all"
                ? threads.length
                : threads.filter((t) => t.status === f).length;
            return (
              <button
                key={f}
                onClick={() => onStatusFilterChange(f)}
                className={cn(
                  "px-2.5 py-1 text-[11px] rounded-md transition-colors",
                  statusFilter === f
                    ? "bg-foreground text-background font-medium shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted",
                )}
              >
                {f === "all" ? "All" : f === "unresolved" ? "Open" : "Resolved"}
                <span className="ml-1 opacity-60">{count}</span>
              </button>
            );
          })}

          <div className="w-px h-4 bg-border mx-1" />

          <select
            value={authorFilter ?? ""}
            onChange={(e) => onAuthorFilterChange(e.target.value || null)}
            className="text-[11px] bg-transparent border border-border rounded-md px-2 py-1 text-muted-foreground cursor-pointer focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">All authors</option>
            <optgroup label="Internal">
              {participants
                .filter((p) => p.type === "internal")
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {getAuthorLabel(p.id)}
                  </option>
                ))}
            </optgroup>
            <optgroup label="External">
              {participants
                .filter((p) => p.type === "external")
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {getAuthorLabel(p.id)}
                  </option>
                ))}
            </optgroup>
          </select>
        </div>
      </div>

      {/* Thread list */}
      <div className="flex-1 overflow-y-auto">
        {threads.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-sm text-muted-foreground">No threads match current filters.</p>
          </div>
        ) : (
          <>
            {/* General threads section */}
            {generalThreads.length > 0 && (
              <div>
                <div className="px-4 pt-3 pb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    General discussion
                  </span>
                </div>
                {generalThreads.map((thread) => (
                  <ThreadCard
                    key={thread.id}
                    thread={thread}
                    onThreadClick={onThreadClick}
                  />
                ))}
              </div>
            )}

            {/* Anchored threads */}
            {anchoredThreads.length > 0 && (
              <div>
                {generalThreads.length > 0 && (
                  <div className="px-4 pt-3 pb-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Inline comments
                    </span>
                  </div>
                )}
                {anchoredThreads.map((thread) => (
                  <ThreadCard
                    key={thread.id}
                    thread={thread}
                    onThreadClick={onThreadClick}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ThreadCard({
  thread,
  onThreadClick,
}: {
  thread: Thread;
  onThreadClick: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const previewComment = thread.comments[0];
  const isAnchored = thread.anchorLine !== null;

  return (
    <div
      className={cn(
        "border-b border-border/40 transition-colors",
        thread.hasDisagreement && thread.status === "unresolved" && "bg-orange-50/40",
        expanded && "bg-accent/20",
      )}
    >
      {/* Collapsed view */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded(!expanded)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpanded(!expanded); } }}
        className="w-full text-left px-4 py-3 hover:bg-accent/30 transition-colors cursor-pointer"
      >
        <div className="flex items-start gap-2.5">
          {/* Status indicator */}
          <div className="mt-1.5 flex-shrink-0">
            <div
              className={cn(
                "w-2 h-2 rounded-full ring-2",
                thread.status === "unresolved"
                  ? "bg-amber-400 ring-amber-100"
                  : "bg-emerald-400 ring-emerald-100",
              )}
            />
          </div>

          <div className="flex-1 min-w-0">
            {/* Author + meta row */}
            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
              <span
                className={cn(
                  "text-[11px] font-medium px-1.5 py-[2px] rounded-[4px] border",
                  getAuthorBadgeClass(previewComment.author),
                )}
              >
                {getAuthorLabel(previewComment.author)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {formatRelativeTime(previewComment.timestamp)}
              </span>
              {thread.hasDisagreement && thread.status === "unresolved" && (
                <span className="text-[10px] px-1.5 py-[2px] rounded-[4px] bg-orange-100 text-orange-600 font-medium border border-orange-200/60">
                  Disagreement
                </span>
              )}
            </div>

            {/* Preview */}
            <p className="text-[12px] text-foreground/75 line-clamp-2 leading-relaxed">
              {previewComment.body}
            </p>

            {/* Bottom meta */}
            <div className="flex items-center gap-2 mt-2">
              <div className="flex -space-x-1.5">
                {thread.authors.slice(0, 5).map((author) => (
                  <span
                    key={author}
                    className={cn(
                      "inline-flex items-center justify-center w-[18px] h-[18px] rounded-full text-[8px] font-bold border-[1.5px] border-background",
                      getAuthorAvatarClass(author),
                    )}
                    title={getAuthorLabel(author)}
                  >
                    {getAuthorInitials(author)[0]}
                  </span>
                ))}
              </div>
              <span className="text-[10px] text-muted-foreground">
                {thread.commentCount} comment{thread.commentCount !== 1 ? "s" : ""}
              </span>
              {isAnchored && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onThreadClick(thread.id);
                  }}
                  className="text-[10px] text-blue-500 hover:text-blue-700 font-medium"
                >
                  Go to line {thread.anchorLine}
                </button>
              )}
              {thread.versions.length > 1 && (
                <Badge variant="outline" className="text-[9px] h-4 px-1.5">
                  {thread.versions.join(" \u2192 ")}
                </Badge>
              )}
              <svg
                className={cn(
                  "w-3.5 h-3.5 text-muted-foreground/50 ml-auto transition-transform duration-200",
                  expanded && "rotate-180",
                )}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded: full thread */}
      {expanded && (
        <div className="px-4 pb-4">
          <div className="ml-[18px] border-l-2 border-border/50 pl-4 space-y-4">
            {thread.comments.map((comment) => (
              <div key={comment.id}>
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={cn(
                      "inline-flex items-center justify-center w-5 h-5 rounded-full text-[9px] font-bold flex-shrink-0",
                      getAuthorAvatarClass(comment.author),
                    )}
                  >
                    {getAuthorInitials(comment.author)}
                  </span>
                  <span className="text-[11px] font-semibold">
                    {getAuthorLabel(comment.author)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatTimestamp(comment.timestamp)}
                  </span>
                  {comment.version !== thread.comments[0].version && (
                    <Badge variant="outline" className="text-[9px] h-4 px-1">
                      {comment.version}
                    </Badge>
                  )}
                </div>
                <p className="text-[12px] leading-relaxed text-foreground/80 ml-7 whitespace-pre-wrap">
                  {comment.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
