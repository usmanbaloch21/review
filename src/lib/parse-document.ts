import type { DocumentSection } from "./types";

const HEADING_RE = /^(#{1,4})\s+(.+)$/;
const UUID_RE = /<!--\s*UUID:\s*([\w-]+)\s*-->/;
const TAG_RE = /\[([^\]]+)\]/;
const STRIKE_RE = /^~~.*~~$/;

/**
 * Parse an Atlas-style markdown document into a tree of sections.
 * Each heading (# to ####) becomes a node; text under it is its content.
 */
export function parseDocument(markdown: string): DocumentSection[] {
  const lines = markdown.split("\n");
  const root: DocumentSection[] = [];
  const stack: { section: DocumentSection; depth: number }[] = [];

  let currentContent: string[] = [];
  let contentStartLine = 1;

  function flushContent() {
    if (stack.length > 0) {
      const top = stack[stack.length - 1].section;
      top.content = currentContent.join("\n").trim();
      top.contentLines = [contentStartLine, contentStartLine + currentContent.length - 1];
    }
    currentContent = [];
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(HEADING_RE);

    if (match) {
      flushContent();
      contentStartLine = i + 2; // line after heading (1-indexed)

      const depth = match[1].length;
      const rawHeading = match[2].trim();

      // Extract UUID
      const uuidMatch = rawHeading.match(UUID_RE);
      const id = uuidMatch ? uuidMatch[1] : `section-${i}`;

      // Clean heading: remove UUID comment, strip ~~
      let heading = rawHeading.replace(UUID_RE, "").trim();
      const isStrikethrough = STRIKE_RE.test(heading) || heading.startsWith("~~");
      heading = heading.replace(/~~/g, "").trim();

      // Extract tag like [Core], [Section], etc.
      const tagMatch = heading.match(TAG_RE);
      const tag = tagMatch ? tagMatch[1] : undefined;

      const section: DocumentSection = {
        id,
        heading,
        headingRaw: rawHeading,
        depth,
        content: "",
        contentLines: [i + 2, i + 2],
        children: [],
        isStrikethrough,
        tag,
      };

      // Pop stack until we find a parent with lower depth
      while (stack.length > 0 && stack[stack.length - 1].depth >= depth) {
        stack.pop();
      }

      if (stack.length === 0) {
        root.push(section);
      } else {
        stack[stack.length - 1].section.children.push(section);
      }

      stack.push({ section, depth });
    } else if (line.trim() !== "---") {
      currentContent.push(line);
    }
  }

  flushContent();
  return root;
}

/**
 * Flatten a section tree into a list, preserving order.
 */
export function flattenSections(sections: DocumentSection[]): DocumentSection[] {
  const result: DocumentSection[] = [];
  function walk(s: DocumentSection) {
    result.push(s);
    s.children.forEach(walk);
  }
  sections.forEach(walk);
  return result;
}

/**
 * Find which section a line number falls within.
 */
export function findSectionForLine(
  sections: DocumentSection[],
  line: number,
): DocumentSection | null {
  const flat = flattenSections(sections);
  // Walk backwards to find the deepest section whose contentLines include this line
  let best: DocumentSection | null = null;
  for (const s of flat) {
    if (s.contentLines[0] <= line && line <= s.contentLines[1]) {
      best = s;
    }
  }
  // If no content match, find the nearest heading above this line
  if (!best) {
    for (const s of flat) {
      if (s.contentLines[0] - 1 <= line) {
        best = s;
      }
    }
  }
  return best;
}
