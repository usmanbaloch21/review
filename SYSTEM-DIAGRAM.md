# System Diagram — Object Model and Relationships

## Object Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         SEED DATA (INPUT)                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────┐    maps to     ┌──────────────┐                      │
│  │ Version  │───────────────▶│   Document   │                      │
│  │          │                │  (markdown)  │                      │
│  │ id: v1   │                │              │                      │
│  │ id: v2   │                │ atlas-base   │                      │
│  │ id: v3   │                │ atlas-draft  │                      │
│  │ label    │                │ atlas-prop.  │                      │
│  └──────────┘                └──────┬───────┘                      │
│                                     │ parsed into                  │
│                                     ▼                              │
│  ┌──────────────────────────────────────────────────┐              │
│  │              DocumentSection (tree)               │              │
│  │                                                   │              │
│  │  id (UUID from markdown)                          │              │
│  │  heading: "A.1.8 - Facilitator Enforcement..."   │              │
│  │  depth: 1-4                                       │              │
│  │  content: body text                               │              │
│  │  contentLines: [start, end]                       │              │
│  │  tag: "Core" | "Section" | "Annotation" | ...    │              │
│  │  children: DocumentSection[]                      │              │
│  └──────────────┬───────────────────────────────────┘              │
│                  │                                                   │
│  ┌───────────┐  │ anchored to    ┌──────────────┐                  │
│  │Participant│  │                │   Comment    │                  │
│  │           │  │                │              │                  │
│  │ id        │──────────────────▶│ id           │                  │
│  │ type:     │  author           │ author       │                  │
│  │  internal │                   │ thread_id  ──┼──┐               │
│  │  external │                   │ timestamp    │  │               │
│  └───────────┘                   │ version ─────┼──┼─▶ Version    │
│                                  │ line ────────┼──┼─▶ Section    │
│                                  │ body         │  │               │
│                                  │ status       │  │               │
│                                  └──────────────┘  │               │
│                                                     │               │
│                                  ┌──────────────┐  │               │
│                                  │    Thread    │◀─┘               │
│                                  │              │                  │
│                                  │ id           │                  │
│                                  │ comments[]   │                  │
│                                  │ status       │                  │
│                                  │ authors[]    │                  │
│                                  │ anchorLine   │                  │
│                                  │ anchorSection│──▶ Section       │
│                                  │ heat (0-1)   │                  │
│                                  │ hasDis-      │                  │
│                                  │  agreement   │                  │
│                                  └──────┬───────┘                  │
│                                         │                           │
│                                         │ source for                │
│                                         ▼                           │
│                        ┌─────────────────────────────┐              │
│                        │     Derived Object          │              │
│                        │                             │              │
│                        │ id                          │              │
│                        │ type:                       │              │
│                        │   synthesized_issue         │              │
│                        │   follow_up_task            │              │
│                        │   decision_record           │              │
│                        │ title                       │              │
│                        │ status                      │              │
│                        │ source_threads[] ──────────▶│ Thread[]    │
│                        │ source_comments[]           │              │
│                        │ participants[]              │              │
│                        │ key_timestamps{}            │              │
│                        │ resolution                  │              │
│                        └─────────────────────────────┘              │
└─────────────────────────────────────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────────┐
│                      COMPUTED (RUNTIME)                             │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Version Pair (e.g. v1-v2)                                         │
│       │                                                             │
│       ▼                                                             │
│  ┌──────────────────────────────────────────────────┐              │
│  │              SectionDiff (tree)                    │              │
│  │                                                   │              │
│  │  sectionId ─────────────────────▶ Section UUID    │              │
│  │  status: unchanged|added|removed|modified         │              │
│  │  contentDiff: DiffSegment[]                       │              │
│  │    └─ { text, type: equal|insert|delete }         │              │
│  │  children: SectionDiff[]                          │              │
│  └──────────────────────────────────────────────────┘              │
│                                                                     │
│  ┌──────────────────────────────────────────────────┐              │
│  │             SectionMeta (tree)                    │              │
│  │                                                   │              │
│  │  sectionId ─────────────────────▶ Section UUID    │              │
│  │  threadCount (rollup)                             │              │
│  │  unresolvedCount (rollup)                         │              │
│  │  commentCount (rollup)                            │              │
│  │  heat: 0-1 (composite score)                      │              │
│  │  children: SectionMeta[]                          │              │
│  └──────────────────────────────────────────────────┘              │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## How Objects Connect — Narrative

### Comment → Thread → Section

Comments are grouped into **threads** by `thread_id`. Each thread's anchor location is determined by the first comment with a non-null `line` field. That line number is mapped to the **document section** it falls within by walking the parsed heading hierarchy of the "to" document version and matching line ranges.

Threads with `line: null` on all comments are **general discussion** threads — they appear in the discussion panel regardless of section selection.

### Thread → Disagreement + Heat

A thread is flagged as having **disagreement** when it has multiple authors AND is unresolved. The **heat score** (0-1) is a composite of:
- Comment density (thread length / 10, capped at 1)
- Unresolved status (+0.4)
- Disagreement flag (+0.3)
- Mixed internal/external authors (+0.2)
- Author count beyond 1 (+0.1)

Heat propagates upward through the section hierarchy: a parent section's heat is the maximum of its direct threads' heat and 80% of its children's heat. This ensures high-level sections surface problems buried deep in the tree.

### Thread → Derived Object (provenance)

Each **derived object** references its `source_threads[]` and optionally `source_comments[]`. This creates a traceable provenance chain:

```
Derived Object (e.g. "Tier 2 elimination")
  └── source thread #01 (20 comments, 5 authors)
       └── anchored to Section A.1.4
  └── source thread #08 (3 comments)
       └── anchored to Section A.1.8.1
  └── source thread #24 (stakeholder feedback)
       └── general discussion
```

Clicking a source thread link in the Insights panel navigates to that thread in the discussion panel, closing the loop from synthesized insight back to raw discussion.

### Version × Section → SectionDiff

When comparing two versions, sections are matched by **UUID** (embedded in the markdown as HTML comments). Each matched pair produces a **SectionDiff** with:
- `status`: unchanged, added, removed, or modified
- `contentDiff`: word-level diff segments via diff-match-patch

Sections present in the "to" version but not "from" are marked `added`. Sections present in "from" but not "to" are marked `removed`. This section-level matching (rather than line-level) is what makes the diff meaningful for governance documents where entire subsections are inserted, restructured, or eliminated.

### SectionMeta (aggregation for the navigator)

**SectionMeta** mirrors the document tree but carries computed thread/comment statistics. Each node aggregates:
- Direct threads anchored to that section
- Rolled-up counts from all descendant sections
- Maximum heat score (with attenuation for depth)

This powers the section navigator's badges and the document view's gutter indicators without re-computing on every render.
