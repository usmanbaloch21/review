# Submission Memo

## What I Built

A self-contained, read-only stakeholder review experience for governance policy artifacts. The app loads the provided seed data (three document versions, 116 comments across 30 threads, 9 participants, and 3 derived objects) and presents a calm, three-panel review interface.

The core experience is a single screen with five interconnected components:

1. **Section Navigator** (left) — A collapsible heading tree mirroring the document's section hierarchy. Each section shows comment count badges and heat-colored indicators that signal where discussion is concentrated. Click any section to scroll the document and filter the discussion panel.

2. **Document Diff View** (center) — The governance document rendered section-by-section with word-level diff highlighting between any two versions. Added content appears in green, removed content in red with strikethrough. A colored left border marks each section's change status (blue = modified, green = added, red = removed). Comment gutter indicators on each section show participant dots and thread counts — click them to focus the discussion panel.

3. **Discussion Panel** (right) — All comment threads, separated into "General discussion" (page-level threads) and "Inline comments" (section-anchored threads). Each thread card shows the opening comment, participant avatars, resolution status, disagreement indicators, and comment count. Threads expand in-place to show the full conversation with author attribution, timestamps, and version badges. Filterable by status (All / Open / Resolved) and by author, with counts updating live.

4. **Version Comparison Selector** (header) — Toggle between three comparisons: Base → Draft, Draft → Proposed, and Base → Proposed. A "Changes only" filter hides unchanged sections to focus on what actually moved. Stats show total comments, open threads, and resolved threads.

5. **Derived Insights Panel** (bottom, toggled) — Three cards showing higher-order objects synthesized from the discussion: a synthesized issue (enforcement proportionality), a follow-up task (define adequate vote explanation), and a decision record (Tier 2 elimination). Each card displays its type, status, summary, and provenance links back to the source threads that produced it.

## What I Deliberately Did Not Build

- **Comment creation or editing** — The app is read-only. The exercise is about the review *experience*, not the mechanics of authoring. Adding comment creation would require persistence and state management that adds complexity without demonstrating product judgment.
- **Authentication and user sessions** — Not needed for a single-reviewer read-only experience.
- **Real-time collaboration** — No WebSocket or polling. The seed data is static.
- **Database or persistence layer** — Data is loaded directly from the seed JSON/markdown files on each request. No Supabase, no PostgreSQL.
- **GitHub integration or version control sync** — The prior codebase (diffshare-snapshot) was built around GitHub PR review. I chose not to carry that dependency because governance documents are not code diffs — they evolve at the section level, not the file/line/commit level.
- **Admin dashboard, invitations, notifications** — Out of scope for the 
- **Full document editor** — The exercise asks for a review experience, not an authoring tool.

## Why I Built Fresh Instead of Extending diffshare-snapshot

The prior codebase is a mature, well-tested SvelteKit application  with sophisticated GitHub bidirectional comment sync. It is genuinely good engineering. I chose not to extend it for four reasons:

1. **Wrong data model for the domain.** diffshare-snapshot anchors comments to `filePath + lineNumber + commitSha` — a model designed for code review. The seed data anchors comments to document versions and line numbers within a structured heading hierarchy. Governance documents evolve at the section level. When a section is revised, comments should travel with that section, not become "outdated" relative to a commit hash.

2. **Infrastructure overhead.** Running diffshare-snapshot locally requires Supabase (PostgreSQL + Auth + Storage + Realtime), a GitHub App configuration, mock GitHub client setup, and Vercel cron jobs. None of this serves the exercise. The 24-hour constraint demands focus on the review experience, not infrastructure setup.

3. **No concept of derived objects.** The seed data includes synthesized issues, follow-up tasks, and decision records — first-class entities with provenance chains back to source discussion. diffshare-snapshot has no analog; comments are just comments. Adding a derived object model to the existing schema would be a significant architectural addition, not a simple extension.

4. **UX acknowledged as needing redesign.** The diffshare team's own documentation flags the Atlas view as "too complex for non-technical reviewers" — precisely the audience the exercise targets. Extending a UX that's already identified as problematic would mean inheriting its problems rather than solving them.

What I borrowed conceptually (not code): version-pinned comments, markdown rendering with sanitization, and the idea of a collapsible document hierarchy.

## How the Solution Handles the Product Requirements

### Scope-aware reading
The version comparison selector lets a reviewer choose exactly which two versions to compare. The "Changes only" toggle hides unchanged sections. The header always shows the current scope ("Base → Draft", "Initial draft for review → Revised after stakeholder feedback"). The section navigator provides a persistent table of contents.

### Moving between text and discussion without losing orientation
Bidirectional linking: clicking a comment gutter indicator in the document filters the discussion panel to that section's threads. Clicking "Go to line" in a thread scrolls the document to the anchored section and highlights it. The section navigator stays visible at all times, showing where you are in the document.

### Handling high comment density without chaos
Progressive disclosure: threads start collapsed, showing only the opening comment, author, and metadata. Expand to see the full conversation. Section grouping separates general discussion from inline comments. Status and author filters reduce noise. The "Changes only" filter eliminates distraction from unchanged sections.

### Recognizing where disagreement is concentrated
Threads with multiple authors and unresolved status receive an orange "Disagreement" badge. Comment gutter indicators use a heat color scale (neutral → amber → orange) based on a composite score of author count, unresolved status, cross-role participation, and comment density. The section navigator surfaces these heat signals at every level of the hierarchy.

### Understanding what remains unresolved
The header shows open vs. resolved thread counts. The discussion panel's "Open" filter shows only unresolved threads with a count. Each thread has an amber or green status dot. The section navigator shows unresolved counts per section.

### Comments becoming higher-order objects
The "Insights" panel displays three derived objects from the seed data, each showing its type (synthesized issue, follow-up task, decision record), status, summary, and provenance links. Clicking a source thread link navigates to that thread in the discussion panel. The decision record includes a timeline of key timestamps showing how stakeholder feedback progressed to implementation.

## How the Comment and Provenance Model Works

See SYSTEM-DIAGRAM.md for the object model and relationships.

The key design decision is **section-based anchoring**. Comments reference a document version and a line number. The system maps each line number to its containing section in the document's heading hierarchy (matched by UUID). This means:

- When a section is revised between versions, comments made against the earlier version still map to the same section in the later version (because the UUID persists).
- The section navigator can aggregate comment counts, heat scores, and unresolved counts at every level of the hierarchy.
- Derived objects reference source threads by ID, and threads reference sections by ID, creating a traceable provenance chain from insight back to the original discussion context.
