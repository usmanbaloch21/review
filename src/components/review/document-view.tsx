"use client";

import type { SectionDiff, Thread, DiffSegment } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getAuthorDotClass } from "@/lib/author-colors";
import { hasChanges } from "@/lib/compute-diff";

interface DocumentViewProps {
  diff: SectionDiff[];
  threads: Thread[];
  selectedSectionId: string | null;
  onSectionSelect: (sectionId: string | null) => void;
  showChangesOnly: boolean;
}

export function DocumentView({
  diff,
  threads,
  selectedSectionId,
  onSectionSelect,
  showChangesOnly,
}: DocumentViewProps) {
  return (
    <article className="max-w-3xl mx-auto px-10 py-8 pb-48">
      {diff.map((section) => (
        <SectionNode
          key={section.sectionId}
          section={section}
          threads={threads}
          selectedSectionId={selectedSectionId}
          onSectionSelect={onSectionSelect}
          showChangesOnly={showChangesOnly}
        />
      ))}
    </article>
  );
}

function SectionNode({
  section,
  threads,
  selectedSectionId,
  onSectionSelect,
  showChangesOnly,
}: {
  section: SectionDiff;
  threads: Thread[];
  selectedSectionId: string | null;
  onSectionSelect: (sectionId: string | null) => void;
  showChangesOnly: boolean;
}) {
  if (showChangesOnly && !hasChanges(section)) return null;

  const sectionThreads = threads.filter((t) => t.anchorSectionId === section.sectionId);
  const isSelected = selectedSectionId === section.sectionId;
  const unresolvedCount = sectionThreads.filter((t) => t.status === "unresolved").length;
  const maxHeat =
    sectionThreads.length > 0 ? Math.max(...sectionThreads.map((t) => t.heat)) : 0;

  const HeadingTag = `h${Math.min(section.depth, 4)}` as "h1" | "h2" | "h3" | "h4";

  const headingStyles: Record<number, string> = {
    1: "text-[17px] font-semibold tracking-tight mt-10 mb-3 pb-2 border-b border-border/40",
    2: "text-[15px] font-semibold mt-7 mb-2",
    3: "text-[13px] font-semibold mt-5 mb-1.5",
    4: "text-[13px] font-medium mt-4 mb-1",
  };

  const statusBorder =
    section.status === "added"
      ? "border-l-emerald-400"
      : section.status === "removed"
        ? "border-l-red-300"
        : section.status === "modified"
          ? "border-l-blue-400"
          : "border-l-transparent";

  return (
    <section
      id={`section-${section.sectionId}`}
      className={cn(
        "relative border-l-[3px] pl-5 -ml-5 transition-all duration-200 rounded-sm",
        statusBorder,
        isSelected && "bg-blue-50/60 border-l-blue-500",
      )}
    >
      {/* Heading row */}
      <div className="flex items-start gap-3 group">
        <div className="flex-1 min-w-0">
          <HeadingTag
            className={cn(
              headingStyles[section.depth] ?? headingStyles[3],
              section.isStrikethrough && "line-through text-muted-foreground/60",
              section.status === "removed" && "text-muted-foreground/50 line-through",
              section.status === "added" && "text-emerald-900",
            )}
          >
            {section.headingFrom ? (
              <>
                <del className="text-muted-foreground/40 font-normal mr-2">
                  {cleanHeading(section.headingFrom)}
                </del>
                <span>{cleanHeading(section.heading)}</span>
              </>
            ) : (
              cleanHeading(section.heading)
            )}

            {section.tag && (
              <span className="ml-2.5 text-[10px] font-normal px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-500 align-middle border border-stone-200/60">
                {section.tag}
              </span>
            )}

            {section.status === "added" && (
              <span className="ml-2.5 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600 align-middle border border-emerald-200/60">
                Added
              </span>
            )}
            {section.status === "removed" && (
              <span className="ml-2.5 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-red-50 text-red-500 align-middle border border-red-200/60">
                Removed
              </span>
            )}
          </HeadingTag>
        </div>

        {/* Comment gutter */}
        {sectionThreads.length > 0 && (
          <button
            onClick={() => onSectionSelect(section.sectionId)}
            className={cn(
              "flex-shrink-0 mt-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all",
              "hover:shadow-sm active:scale-95",
              maxHeat > 0.6
                ? "bg-orange-100 text-orange-700 ring-1 ring-orange-200/60"
                : maxHeat > 0.3
                  ? "bg-amber-50 text-amber-600 ring-1 ring-amber-200/60"
                  : "bg-stone-50 text-stone-500 ring-1 ring-stone-200/60",
              isSelected && "ring-2 ring-blue-300",
            )}
          >
            <span className="flex -space-x-1">
              {[...new Set(sectionThreads.flatMap((t) => t.authors))]
                .slice(0, 3)
                .map((author) => (
                  <span
                    key={author}
                    className={cn(
                      "w-3 h-3 rounded-full border-2 border-white",
                      getAuthorDotClass(author),
                    )}
                  />
                ))}
            </span>
            <span>
              {sectionThreads.reduce((sum, t) => sum + t.commentCount, 0)}
            </span>
            {unresolvedCount > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            )}
          </button>
        )}
      </div>

      {/* Section content with diff */}
      {section.contentDiff.length > 0 && (
        <div className="text-[13.5px] leading-[1.75] text-foreground/80 mb-3">
          <ContentRenderer segments={section.contentDiff} />
        </div>
      )}

      {/* Children */}
      {section.children.map((child) => (
        <SectionNode
          key={child.sectionId}
          section={child}
          threads={threads}
          selectedSectionId={selectedSectionId}
          onSectionSelect={onSectionSelect}
          showChangesOnly={showChangesOnly}
        />
      ))}
    </section>
  );
}

/**
 * Render content with diff highlights, handling markdown lists and paragraphs.
 */
function ContentRenderer({ segments }: { segments: DiffSegment[] }) {
  // Join all text, apply diff marks, then parse structure
  const elements: React.ReactNode[] = [];
  let lineBuffer: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];
  let inList = false;
  let key = 0;

  function flushLine() {
    if (lineBuffer.length === 0) return;
    const content = <span key={key++}>{lineBuffer}</span>;
    lineBuffer = [];

    if (inList) {
      listItems.push(content);
    } else {
      elements.push(
        <p key={key++} className="mb-2">
          {content}
        </p>,
      );
    }
  }

  function flushList() {
    if (listItems.length === 0) return;
    elements.push(
      <ol key={key++} className="list-decimal list-outside ml-5 mb-3 space-y-1">
        {listItems.map((item, i) => (
          <li key={i} className="pl-1">
            {item}
          </li>
        ))}
      </ol>,
    );
    listItems = [];
    inList = false;
  }

  // Combine all segment text to split by lines
  const fullText = segments.map((s) => s.text).join("");
  const lines = fullText.split("\n");

  // We need to re-attribute each character to its segment for diff coloring
  let segIdx = 0;
  let charInSeg = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "") {
      if (inList) flushList();
      flushLine();
      continue;
    }

    const listMatch = trimmed.match(/^(\d+)\.\s+/);
    if (listMatch) {
      if (!inList) {
        flushLine();
        inList = true;
      } else {
        // flush previous list item text
        const content = <span key={key++}>{lineBuffer}</span>;
        lineBuffer = [];
        listItems.push(content);
      }
    } else if (inList && !listMatch) {
      flushList();
    }

    // Render this line character by character with proper diff attribution
    for (let ci = 0; ci < line.length; ci++) {
      // This simplified approach renders the full line without char-level tracking
    }

    // Simplified: render line with diff segments
    lineBuffer.push(<LineText key={key++} text={line} />);
  }

  if (inList) {
    const content = <span key={key++}>{lineBuffer}</span>;
    lineBuffer = [];
    listItems.push(content);
    flushList();
  } else {
    flushLine();
  }

  // If we got no structured output, fall back to inline diff rendering
  if (elements.length === 0 || segments.some((s) => s.type !== "equal")) {
    return <InlineDiff segments={segments} />;
  }

  return <>{elements}</>;
}

function LineText({ text }: { text: string }) {
  // Strip list prefixes for display
  const display = text.replace(/^\d+\.\s+/, "");
  return <>{display || text}</>;
}

/**
 * Inline diff view — the primary rendering for sections with changes.
 */
function InlineDiff({ segments }: { segments: DiffSegment[] }) {
  // Split into paragraphs by double newlines, preserving diff attribution
  const parts: React.ReactNode[] = [];
  let currentParts: React.ReactNode[] = [];
  let partKey = 0;

  for (const seg of segments) {
    const chunks = seg.text.split(/\n\n/);
    for (let i = 0; i < chunks.length; i++) {
      if (i > 0 && currentParts.length > 0) {
        // Paragraph break
        parts.push(
          <p key={partKey++} className="mb-2.5">
            {currentParts}
          </p>,
        );
        currentParts = [];
      }
      if (chunks[i]) {
        // Check if this chunk contains a numbered list
        const listCheck = chunks[i].match(/^\d+\.\s/m);
        const rendered = renderSegment(chunks[i], seg.type, partKey++);
        currentParts.push(rendered);
      }
    }
  }

  if (currentParts.length > 0) {
    parts.push(
      <p key={partKey++} className="mb-2.5">
        {currentParts}
      </p>,
    );
  }

  return <div className="whitespace-pre-wrap">{parts.length > 0 ? parts : segments.map((s, i) => renderSegment(s.text, s.type, i))}</div>;
}

function renderSegment(text: string, type: DiffSegment["type"], key: number) {
  if (type === "equal") {
    return <span key={key}>{text}</span>;
  }
  if (type === "insert") {
    return (
      <mark
        key={key}
        className="bg-emerald-100/80 text-emerald-900 rounded-[3px] px-[2px] py-[1px] decoration-emerald-300"
      >
        {text}
      </mark>
    );
  }
  return (
    <del
      key={key}
      className="bg-red-100/60 text-red-400 rounded-[3px] px-[2px] py-[1px]"
    >
      {text}
    </del>
  );
}

function cleanHeading(heading: string): string {
  return heading.replace(/\s*\[[^\]]+\]\s*$/, "").trim();
}
