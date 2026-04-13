import type { RawComment, Thread, DocumentSection, SectionMeta, Participant } from "./types";
import { flattenSections, findSectionForLine } from "./parse-document";

/**
 * Group raw comments into threads, compute metadata.
 */
export function buildThreads(
  comments: RawComment[],
  participants: Participant[],
  sections: DocumentSection[],
  activeVersion: "v2" | "v3",
): Thread[] {
  const grouped = new Map<string, RawComment[]>();

  for (const c of comments) {
    if (!grouped.has(c.thread_id)) {
      grouped.set(c.thread_id, []);
    }
    grouped.get(c.thread_id)!.push(c);
  }

  const participantMap = new Map(participants.map((p) => [p.id, p]));

  const threads: Thread[] = [];
  for (const [threadId, threadComments] of grouped) {
    const sorted = threadComments.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );

    const authors = [...new Set(sorted.map((c) => c.author))];
    const versions = [...new Set(sorted.map((c) => c.version))];
    const anchorLine = sorted.find((c) => c.line !== null)?.line ?? null;

    // Find which section this thread anchors to
    let anchorSectionId: string | null = null;
    if (anchorLine !== null) {
      // Use the active version's document to map lines
      const section = findSectionForLine(sections, anchorLine);
      anchorSectionId = section?.id ?? null;
    }

    const status = sorted[0].status; // all comments in a thread share status

    // Compute disagreement: multiple authors with different roles
    const authorTypes = new Set(authors.map((a) => participantMap.get(a)?.type));
    const hasMultipleAuthors = authors.length >= 2;
    const hasMixedRoles = authorTypes.size > 1;
    const hasDisagreement = hasMultipleAuthors && status === "unresolved";

    // Heat score: multi-factor
    const densityFactor = Math.min(sorted.length / 10, 1);
    const unresolvedFactor = status === "unresolved" ? 0.4 : 0;
    const disagreementFactor = hasDisagreement ? 0.3 : 0;
    const mixedRoleFactor = hasMixedRoles ? 0.2 : 0;
    const authorFactor = Math.min((authors.length - 1) / 4, 0.1);
    const heat = Math.min(
      densityFactor + unresolvedFactor + disagreementFactor + mixedRoleFactor + authorFactor,
      1,
    );

    threads.push({
      id: threadId,
      comments: sorted,
      status,
      authors,
      anchorLine,
      anchorSectionId,
      versions,
      firstTimestamp: sorted[0].timestamp,
      lastTimestamp: sorted[sorted.length - 1].timestamp,
      commentCount: sorted.length,
      hasDisagreement,
      heat,
    });
  }

  return threads.sort(
    (a, b) => new Date(a.firstTimestamp).getTime() - new Date(b.firstTimestamp).getTime(),
  );
}

/**
 * Build section metadata tree with thread/comment counts and heat.
 */
export function buildSectionMeta(
  sections: DocumentSection[],
  threads: Thread[],
): SectionMeta[] {
  function buildMeta(section: DocumentSection): SectionMeta {
    const childMetas = section.children.map(buildMeta);

    // Threads directly anchored to this section
    const directThreads = threads.filter((t) => t.anchorSectionId === section.id);
    const directComments = directThreads.reduce((sum, t) => sum + t.commentCount, 0);
    const directUnresolved = directThreads.filter((t) => t.status === "unresolved").length;

    // Include children counts for the rollup
    const childThreads = childMetas.reduce((sum, c) => sum + c.threadCount, 0);
    const childComments = childMetas.reduce((sum, c) => sum + c.commentCount, 0);
    const childUnresolved = childMetas.reduce((sum, c) => sum + c.unresolvedCount, 0);

    const totalThreads = directThreads.length + childThreads;
    const totalComments = directComments + childComments;
    const totalUnresolved = directUnresolved + childUnresolved;

    // Heat: max of direct thread heat and children heat
    const directHeat = directThreads.length > 0
      ? Math.max(...directThreads.map((t) => t.heat))
      : 0;
    const childHeat = childMetas.length > 0
      ? Math.max(...childMetas.map((c) => c.heat))
      : 0;
    const heat = Math.max(directHeat, childHeat * 0.8); // Children heat attenuated

    return {
      sectionId: section.id,
      heading: section.heading,
      depth: section.depth,
      threadCount: totalThreads,
      unresolvedCount: totalUnresolved,
      commentCount: totalComments,
      heat,
      children: childMetas,
    };
  }

  return sections.map(buildMeta);
}

/**
 * Get threads for a specific section (direct only, not children).
 */
export function getThreadsForSection(threads: Thread[], sectionId: string): Thread[] {
  return threads.filter((t) => t.anchorSectionId === sectionId);
}

/**
 * Get general (non-anchored) threads.
 */
export function getGeneralThreads(threads: Thread[]): Thread[] {
  return threads.filter((t) => t.anchorLine === null);
}
