"use client";

import { useState, useCallback } from "react";
import type {
  SectionDiff,
  Thread,
  SectionMeta,
  Participant,
  RawDerivedObject,
  Version,
  VersionPair,
  RawComment,
} from "@/lib/types";
import { ReviewHeader } from "./review-header";
import { SectionNavigator } from "./section-navigator";
import { DocumentView } from "./document-view";
import { DiscussionPanel } from "./discussion-panel";
import { DerivedObjectsBar } from "./derived-objects-bar";

interface ReviewShellProps {
  diff: SectionDiff[];
  threads: Thread[];
  sectionMeta: SectionMeta[];
  participants: Participant[];
  derivedObjects: RawDerivedObject[];
  versions: Version[];
  versionPair: VersionPair;
  fromVersion: Version;
  toVersion: Version;
  comments: RawComment[];
}

export function ReviewShell({
  diff,
  threads,
  sectionMeta,
  participants,
  derivedObjects,
  versions,
  versionPair,
  fromVersion,
  toVersion,
  comments,
}: ReviewShellProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [discussionOpen, setDiscussionOpen] = useState(true);
  const [showDerived, setShowDerived] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "resolved" | "unresolved">("all");
  const [authorFilter, setAuthorFilter] = useState<string | null>(null);
  const [showChangesOnly, setShowChangesOnly] = useState(false);

  const handleSectionSelect = useCallback((sectionId: string | null) => {
    setSelectedSectionId(sectionId);
    if (sectionId) {
      setDiscussionOpen(true);
    }
  }, []);

  const handleThreadClick = useCallback((threadId: string) => {
    const thread = threads.find((t) => t.id === threadId);
    if (thread?.anchorSectionId) {
      setSelectedSectionId(thread.anchorSectionId);
      // Scroll to the section in the document
      const el = document.getElementById(`section-${thread.anchorSectionId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [threads]);

  // Filter threads for the discussion panel
  const filteredThreads = threads.filter((t) => {
    if (selectedSectionId && t.anchorSectionId !== selectedSectionId && t.anchorLine !== null) {
      return false;
    }
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (authorFilter && !t.authors.includes(authorFilter)) return false;
    return true;
  });

  // Stats
  const totalComments = comments.length;
  const unresolvedThreads = threads.filter((t) => t.status === "unresolved").length;
  const resolvedThreads = threads.filter((t) => t.status === "resolved").length;

  return (
    <div className="h-full flex flex-col">
      <ReviewHeader
        fromVersion={fromVersion}
        toVersion={toVersion}
        versions={versions}
        versionPair={versionPair}
        totalComments={totalComments}
        unresolvedThreads={unresolvedThreads}
        resolvedThreads={resolvedThreads}
        discussionOpen={discussionOpen}
        onToggleDiscussion={() => setDiscussionOpen(!discussionOpen)}
        showDerived={showDerived}
        onToggleDerived={() => setShowDerived(!showDerived)}
        showChangesOnly={showChangesOnly}
        onToggleChangesOnly={() => setShowChangesOnly(!showChangesOnly)}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Section Navigator */}
        <div className="w-64 flex-shrink-0 border-r border-border overflow-y-auto bg-muted/30">
          <SectionNavigator
            sectionMeta={sectionMeta}
            selectedSectionId={selectedSectionId}
            onSelect={handleSectionSelect}
          />
        </div>

        {/* Document View */}
        <div className="flex-1 overflow-y-auto">
          <DocumentView
            diff={diff}
            threads={threads}
            selectedSectionId={selectedSectionId}
            onSectionSelect={handleSectionSelect}
            showChangesOnly={showChangesOnly}
          />
        </div>

        {/* Discussion Panel */}
        {discussionOpen && (
          <div className="w-[420px] flex-shrink-0 border-l border-border overflow-y-auto bg-card">
            <DiscussionPanel
              threads={filteredThreads}
              allThreads={threads}
              participants={participants}
              selectedSectionId={selectedSectionId}
              statusFilter={statusFilter}
              authorFilter={authorFilter}
              onStatusFilterChange={setStatusFilter}
              onAuthorFilterChange={setAuthorFilter}
              onThreadClick={handleThreadClick}
              onClearSection={() => setSelectedSectionId(null)}
            />
          </div>
        )}
      </div>

      {/* Derived Objects Bar */}
      {showDerived && (
        <DerivedObjectsBar
          derivedObjects={derivedObjects}
          threads={threads}
          participants={participants}
          onThreadClick={handleThreadClick}
          onClose={() => setShowDerived(false)}
        />
      )}
    </div>
  );
}
