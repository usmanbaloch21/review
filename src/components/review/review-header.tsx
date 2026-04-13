"use client";

import type { Version, VersionPair } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

interface ReviewHeaderProps {
  fromVersion: Version;
  toVersion: Version;
  versions: Version[];
  versionPair: VersionPair;
  totalComments: number;
  unresolvedThreads: number;
  resolvedThreads: number;
  discussionOpen: boolean;
  onToggleDiscussion: () => void;
  showDerived: boolean;
  onToggleDerived: () => void;
  showChangesOnly: boolean;
  onToggleChangesOnly: () => void;
}

const VERSION_PAIRS: { value: VersionPair; label: string }[] = [
  { value: "v1-v2", label: "Base \u2192 Draft" },
  { value: "v2-v3", label: "Draft \u2192 Proposed" },
  { value: "v1-v3", label: "Base \u2192 Proposed" },
];

export function ReviewHeader({
  fromVersion,
  toVersion,
  versionPair,
  totalComments,
  unresolvedThreads,
  resolvedThreads,
  discussionOpen,
  onToggleDiscussion,
  showDerived,
  onToggleDerived,
  showChangesOnly,
  onToggleChangesOnly,
}: ReviewHeaderProps) {
  const router = useRouter();

  return (
    <header className="flex-shrink-0 border-b border-border bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] px-5 py-2.5 z-20">
      <div className="flex items-center justify-between gap-4">
        {/* Left: branding + version scope */}
        <div className="flex items-center gap-5 min-w-0">
          {/* Title block */}
          <div className="flex-shrink-0">
            <h1 className="text-[15px] font-semibold tracking-tight text-foreground leading-tight">
              Aligned Delegate Governance
            </h1>
            <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
              Article A.1 — Policy Review
            </p>
          </div>

          {/* Divider */}
          <div className="w-px h-8 bg-border flex-shrink-0" />

          {/* Version comparison tabs */}
          <div className="flex items-center gap-0.5 bg-muted/60 rounded-lg p-0.5">
            {VERSION_PAIRS.map((vp) => (
              <button
                key={vp.value}
                onClick={() => router.push(`/?compare=${vp.value}`)}
                className={cn(
                  "px-3 py-1.5 text-[11px] rounded-md transition-all duration-150",
                  versionPair === vp.value
                    ? "bg-white text-foreground font-semibold shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {vp.label}
              </button>
            ))}
          </div>

          {/* Scope description */}
          <div className="text-[11px] text-muted-foreground truncate hidden xl:block">
            {fromVersion.label}
            <span className="mx-1.5 text-muted-foreground/40">\u2192</span>
            {toVersion.label}
          </div>
        </div>

        {/* Right: stats + view controls */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Stats */}
          <div className="flex items-center gap-1.5">
            <Stat label="comments" value={totalComments} />
            <Stat label="open" value={unresolvedThreads} variant="warning" />
            <Stat label="resolved" value={resolvedThreads} variant="success" />
          </div>

          <div className="w-px h-6 bg-border" />

          {/* View toggles */}
          <div className="flex items-center gap-1">
            <ToggleButton
              active={showChangesOnly}
              onClick={onToggleChangesOnly}
              label="Changes"
            />
            <ToggleButton
              active={showDerived}
              onClick={onToggleDerived}
              label="Insights"
            />
            <ToggleButton
              active={discussionOpen}
              onClick={onToggleDiscussion}
              label="Discussion"
            />
          </div>
        </div>
      </div>
    </header>
  );
}

function Stat({
  label,
  value,
  variant,
}: {
  label: string;
  value: number;
  variant?: "warning" | "success";
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1 px-2 py-1 rounded-md text-[11px]",
        variant === "warning" && "bg-amber-50 text-amber-700",
        variant === "success" && "bg-emerald-50 text-emerald-700",
        !variant && "bg-muted/60 text-muted-foreground",
      )}
    >
      <span className="font-semibold tabular-nums">{value}</span>
      <span className="opacity-70">{label}</span>
    </div>
  );
}

function ToggleButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <Button
      variant={active ? "default" : "ghost"}
      size="sm"
      className={cn(
        "text-[11px] h-7 px-2.5",
        active && "shadow-sm",
      )}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}
