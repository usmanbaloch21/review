// ── Seed data shapes (match JSON exactly) ──────────────────────────

export interface RawComment {
  id: string;
  author: string;
  thread_id: string;
  timestamp: string;
  version: "v1" | "v2" | "v3";
  line: number | null;
  body: string;
  status: "resolved" | "unresolved";
}

export interface Participant {
  id: string;
  type: "internal" | "external";
}

export interface Version {
  id: "v1" | "v2" | "v3";
  file: string;
  label: string;
}

export interface RawDerivedObject {
  id: string;
  type: "synthesized_issue" | "follow_up_task" | "decision_record";
  title: string;
  summary?: string;
  description?: string;
  decision?: string;
  status: string;
  priority?: string;
  source_threads: string[];
  source_comments?: string[];
  participants?: string[];
  resolution?: string;
  key_timestamps?: Record<string, string>;
}

// ── Parsed document model ──────────────────────────────────────────

export interface DocumentSection {
  id: string; // UUID from comment or generated
  heading: string; // e.g. "A.1.4 - Alignment Conserver Adjudication"
  headingRaw: string; // Full raw heading line
  depth: number; // 1 = #, 2 = ##, 3 = ###, 4 = ####
  content: string; // Body text under this heading (not including children)
  contentLines: [number, number]; // [startLine, endLine] in source doc
  children: DocumentSection[];
  isStrikethrough: boolean;
  tag?: string; // e.g. "Core", "Section", "Annotation", "Active Data Controller"
}

// ── Diff model ─────────────────────────────────────────────────────

export type DiffSegment = {
  text: string;
  type: "equal" | "insert" | "delete";
};

export interface SectionDiff {
  sectionId: string;
  heading: string;
  headingFrom?: string; // if heading changed
  depth: number;
  tag?: string;
  status: "unchanged" | "added" | "removed" | "modified";
  contentDiff: DiffSegment[];
  isStrikethrough: boolean;
  children: SectionDiff[];
  // for mapping
  fromSection?: DocumentSection;
  toSection?: DocumentSection;
}

// ── Thread / comment model ─────────────────────────────────────────

export interface Thread {
  id: string;
  comments: RawComment[];
  status: "resolved" | "unresolved";
  authors: string[];
  anchorLine: number | null;
  anchorSectionId: string | null;
  versions: string[];
  firstTimestamp: string;
  lastTimestamp: string;
  commentCount: number;
  // Computed
  hasDisagreement: boolean;
  heat: number; // 0-1 score combining multi-author, unresolved, density
}

// ── Section metadata (for navigator) ──────────────────────────────

export interface SectionMeta {
  sectionId: string;
  heading: string;
  depth: number;
  threadCount: number;
  unresolvedCount: number;
  commentCount: number;
  heat: number; // 0-1
  children: SectionMeta[];
}

// ── Version comparison pair ────────────────────────────────────────

export type VersionPair = "v1-v2" | "v2-v3" | "v1-v3";
