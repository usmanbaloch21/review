"use client";

import { useState } from "react";
import type { SectionMeta } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SectionNavigatorProps {
  sectionMeta: SectionMeta[];
  selectedSectionId: string | null;
  onSelect: (sectionId: string | null) => void;
}

export function SectionNavigator({
  sectionMeta,
  selectedSectionId,
  onSelect,
}: SectionNavigatorProps) {
  return (
    <nav className="py-3">
      <div className="px-4 pb-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Sections
        </h2>
      </div>
      <div className="space-y-0.5">
        {/* "All" option */}
        <button
          onClick={() => onSelect(null)}
          className={cn(
            "w-full text-left px-4 py-1.5 text-xs transition-colors",
            selectedSectionId === null
              ? "bg-accent text-accent-foreground font-medium"
              : "text-muted-foreground hover:text-foreground hover:bg-accent/50",
          )}
        >
          All sections
        </button>
        {sectionMeta.map((meta) => (
          <NavItem
            key={meta.sectionId}
            meta={meta}
            selectedSectionId={selectedSectionId}
            onSelect={onSelect}
            depth={0}
          />
        ))}
      </div>
    </nav>
  );
}

function NavItem({
  meta,
  selectedSectionId,
  onSelect,
  depth,
}: {
  meta: SectionMeta;
  selectedSectionId: string | null;
  onSelect: (id: string | null) => void;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(true);
  const isSelected = selectedSectionId === meta.sectionId;
  const hasChildren = meta.children.length > 0;

  // Extract the section number (e.g., "A.1.4") from the heading
  const sectionNum = meta.heading.match(/^(A\.\d+(?:\.\d+)*)/)?.[1] ?? "";
  const sectionTitle = meta.heading.replace(/^A\.\d+(?:\.\d+)*\s*-\s*/, "").replace(/\s*\[.*\]$/, "");

  // Heat color
  const heatBg =
    meta.heat > 0.6
      ? "bg-orange-100 text-orange-700"
      : meta.heat > 0.3
        ? "bg-amber-50 text-amber-600"
        : "";

  return (
    <div>
      <button
        onClick={() => {
          onSelect(meta.sectionId);
          const el = document.getElementById(`section-${meta.sectionId}`);
          el?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        className={cn(
          "w-full text-left flex items-center gap-1.5 py-1.5 pr-3 text-xs transition-colors group",
          isSelected
            ? "bg-accent text-accent-foreground font-medium"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/50",
        )}
        style={{ paddingLeft: `${depth * 12 + 16}px` }}
      >
        {/* Expand toggle for items with children */}
        {hasChildren && (
          <span
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            className="w-3 h-3 flex items-center justify-center text-muted-foreground hover:text-foreground flex-shrink-0"
          >
            <svg
              className={cn("w-2.5 h-2.5 transition-transform", expanded && "rotate-90")}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </span>
        )}
        {!hasChildren && <span className="w-3 flex-shrink-0" />}

        {/* Section number */}
        <span className="font-mono text-[10px] text-muted-foreground flex-shrink-0">
          {sectionNum}
        </span>

        {/* Title */}
        <span className="truncate flex-1">{sectionTitle}</span>

        {/* Badges */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {meta.unresolvedCount > 0 && (
            <span
              className={cn(
                "inline-flex items-center justify-center min-w-[18px] h-4 px-1 rounded-full text-[10px] font-medium",
                heatBg || "bg-muted text-muted-foreground",
              )}
            >
              {meta.unresolvedCount}
            </span>
          )}
          {meta.commentCount > 0 && meta.unresolvedCount === 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-4 px-1 rounded-full text-[10px] bg-muted text-muted-foreground">
              {meta.commentCount}
            </span>
          )}
        </div>
      </button>

      {/* Children */}
      {expanded && hasChildren && (
        <div>
          {meta.children.map((child) => (
            <NavItem
              key={child.sectionId}
              meta={child}
              selectedSectionId={selectedSectionId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
