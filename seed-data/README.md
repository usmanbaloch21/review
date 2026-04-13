# Seed Data

This directory contains a frozen snapshot of a real governance policy review, anonymized for use as the take-home exercise dataset.

## Files

### Document versions
- `atlas-base.md` (v1) -- The governance document before any changes were proposed
- `atlas-draft.md` (v2) -- Initial draft submitted for review
- `atlas-proposed.md` (v3) -- Revised version after stakeholder feedback

Each file uses Atlas format: heading depth defines hierarchy, section identifiers use `A.x.y.z` numbering, and each section has a stable UUID in an HTML comment. The full format specification is at [ATLAS_MARKDOWN_SYNTAX.md](https://github.com/sky-ecosystem/next-gen-atlas/blob/main/ATLAS_MARKDOWN_SYNTAX.md) in the public Sky Atlas repository.

### Metadata
- `versions.json` -- Version identifiers and labels
- `participants.json` -- Participant IDs and internal/external classification
- `comments.json` -- All review comments (flat list with thread grouping)
- `derived-objects.json` -- Higher-order objects synthesized from the review discussion

## Data format

### Comments
Each comment has:
- `id` -- Unique identifier
- `author` -- Participant ID
- `thread_id` -- Groups comments into discussion threads
- `timestamp` -- When the comment was posted
- `version` -- Which document version this comment was made against (`v1`, `v2`, or `v3`)
- `line` -- Line number in the version file this comment anchors to, or `null` for page-level discussion
- `body` -- The comment text
- `status` -- Thread-level status: `resolved` or `unresolved`

### Versions
The three document versions represent logical stages of the review:
- v1 is the baseline before edits
- v2 is the initial draft that reviewers commented on
- v3 incorporates feedback (notably collapsing three breach tiers to two)

Versions are logically ordered (v1 precedes v2 precedes v3) but review activity may overlap across versions -- a reviewer may comment on v2 after v3 already exists.
