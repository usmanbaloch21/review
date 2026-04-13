import DiffMatchPatch from "diff-match-patch";
import type { DocumentSection, SectionDiff, DiffSegment } from "./types";

const dmp = new DiffMatchPatch();

/**
 * Compute word-level diff between two strings.
 */
export function computeTextDiff(from: string, to: string): DiffSegment[] {
  if (!from && !to) return [];
  if (!from) return [{ text: to, type: "insert" }];
  if (!to) return [{ text: from, type: "delete" }];

  const diffs = dmp.diff_main(from, to);
  dmp.diff_cleanupSemantic(diffs);

  return diffs.map(([op, text]) => ({
    text,
    type: op === 0 ? "equal" : op === 1 ? "insert" : "delete",
  }));
}

/**
 * Match sections between two document versions by UUID.
 * Returns a diff tree showing what changed.
 */
export function diffSections(
  fromSections: DocumentSection[],
  toSections: DocumentSection[],
): SectionDiff[] {
  const fromMap = new Map<string, DocumentSection>();
  buildMap(fromSections, fromMap);

  const toMap = new Map<string, DocumentSection>();
  buildMap(toSections, toMap);

  // Process the "to" side as the primary, marking sections from "from" that are missing
  const result = diffSectionList(fromSections, toSections, fromMap, toMap);
  return result;
}

function buildMap(sections: DocumentSection[], map: Map<string, DocumentSection>) {
  for (const s of sections) {
    map.set(s.id, s);
    buildMap(s.children, map);
  }
}

function diffSectionList(
  fromList: DocumentSection[],
  toList: DocumentSection[],
  fromMap: Map<string, DocumentSection>,
  toMap: Map<string, DocumentSection>,
): SectionDiff[] {
  const result: SectionDiff[] = [];
  const processedFromIds = new Set<string>();

  // First, process all sections in the "to" list
  for (const toSec of toList) {
    const fromSec = fromMap.get(toSec.id);

    if (!fromSec) {
      // New section added
      result.push({
        sectionId: toSec.id,
        heading: toSec.heading,
        depth: toSec.depth,
        tag: toSec.tag,
        status: "added",
        contentDiff: toSec.content ? [{ text: toSec.content, type: "insert" }] : [],
        isStrikethrough: toSec.isStrikethrough,
        children: diffSectionList([], toSec.children, fromMap, toMap),
        toSection: toSec,
      });
    } else {
      processedFromIds.add(fromSec.id);
      const contentChanged = fromSec.content.trim() !== toSec.content.trim();
      const headingChanged = fromSec.heading !== toSec.heading;

      result.push({
        sectionId: toSec.id,
        heading: toSec.heading,
        headingFrom: headingChanged ? fromSec.heading : undefined,
        depth: toSec.depth,
        tag: toSec.tag,
        status: contentChanged || headingChanged ? "modified" : "unchanged",
        contentDiff: contentChanged
          ? computeTextDiff(fromSec.content.trim(), toSec.content.trim())
          : toSec.content.trim()
            ? [{ text: toSec.content.trim(), type: "equal" }]
            : [],
        isStrikethrough: toSec.isStrikethrough,
        children: diffSectionList(fromSec.children, toSec.children, fromMap, toMap),
        fromSection: fromSec,
        toSection: toSec,
      });
    }
  }

  // Now add sections from "from" that don't appear in "to" (removed)
  for (const fromSec of fromList) {
    if (!processedFromIds.has(fromSec.id) && !toMap.has(fromSec.id)) {
      result.push({
        sectionId: fromSec.id,
        heading: fromSec.heading,
        depth: fromSec.depth,
        tag: fromSec.tag,
        status: "removed",
        contentDiff: fromSec.content ? [{ text: fromSec.content, type: "delete" }] : [],
        isStrikethrough: fromSec.isStrikethrough,
        children: diffSectionList(fromSec.children, [], fromMap, toMap),
        fromSection: fromSec,
      });
    }
  }

  return result;
}

/**
 * Check if a SectionDiff tree has any actual changes.
 */
export function hasChanges(diff: SectionDiff): boolean {
  if (diff.status !== "unchanged") return true;
  return diff.children.some(hasChanges);
}
