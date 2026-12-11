# Decisions

Append-only log. Never edit or delete an entry; supersede it with a new one that names the old.

## 0001: Specs and tickets live in docs/specs/

**Date:** 2026-12-11
**Status:** accepted

The issue tracker is local markdown in this repo. A spec is `docs/specs/NNN-slug.md`; its tickets
are `docs/specs/NNN-slug/NN-slug.md`, each starting with `Status: ready-for-agent|in-progress|done|wontfix`
and `Blocked by: NN|None`. No GitHub Issues, no `.scratch/`.

**Why:** work history stays in the repo next to the code, readable by humans and agents alike, and
the same files are a data source for the mind map itself.

## 0002: Decision log replaces ADRs

**Date:** 2026-12-11
**Status:** accepted

Architectural and product decisions go in this file, as numbered entries, instead of separate ADR
files under `docs/adr/`. Skills that would write an ADR append an entry here instead.

**Why:** one append-only file is easier to scan and keeps decisions in one place.

## 0003: The map is a view on top of Claude's normal workflow

**Date:** 2026-12-11
**Status:** accepted

Development Mindmap works on any project and requires no doc layout. Claude keeps its normal workflow
(specs, tickets, decision log, session log); the map is an extra, human-friendly view of that work.
It never replaces a project's tracker. This repo keeps `docs/specs/` as its tracker.

**Why:** the user wants an interface for people, not a new way of working for Claude.

## 0004: Claude writes the map; it is not parsed from docs

**Date:** 2026-12-11
**Status:** accepted

Claude records work on the map as it goes. Each task links to the spec, commit or decision that holds
the details. Importing from known doc layouts is a backlog idea.

**Why:** works on any project, and gives the user's priorities (M2) a place Claude can read them back from.

## 0005: Installed as a Claude Code plugin with a skill and hooks

**Date:** 2026-12-11
**Status:** accepted

The plugin holds a map skill (when and how to update the map) and hooks: a reminder at session end if
Claude worked without updating the map, and a pointer to the map at session start. The user can install
it in any project or fold its instructions into a shared CLAUDE file.

**Why:** "installed in Claude" and reusable across projects.

## 0006: Each project's map lives in its own claude.ai artifact page

**Date:** 2026-12-11
**Status:** accepted

One artifact page per project, titled `Mindmap: <project name>`, with the map's data in the page's
database. Claude writes to it with the claude-artifacts tools; people open the page. Nothing is added to
the project repo. If the artifact tools turn out not to be reachable from the user's local Claude Code,
fall back to a map file in the repo plus a local viewer (supersede this entry).

**Why:** sharing, per-viewer state and write-back come with the platform; no server to run.

## 0007: Boss-level granularity

**Date:** 2026-12-11
**Status:** accepted

A node is a main task: the kind of work you would report to a boss ("changed the lightbulb"), roughly a
ticket. No sub-task nodes. Claude updates the map when a main task is planned, started, finished,
blocked or dropped; small work done in one go is a single update when it is finished. Commits are links
in a task's history, never nodes.

**Why:** the map is for seeing progress, not for logging every step.

## 0008: Branches are subjects; a task belongs to exactly one branch

**Date:** 2026-12-11
**Status:** accepted

The project sits in the centre; each branch is a subject (a unit, a system, a feature); tasks run outward
in creation order. Claude creates a branch only for a new subject. A change touching several subjects
becomes one task on each subject's branch; there are no "related" links. Blockers are the only
cross-branch link, drawn as red arrows.

**Why:** following one branch tells the whole story of one subject.

## 0009: The map page is one HTML file with plain JavaScript, d3 and SVG

**Date:** 2026-12-11
**Status:** accepted

No build step. d3 lays out the radial tree; SVG draws it.

**Why:** simple to publish as an artifact and easy to change.

## 0010: Viewers read; only the owner writes map data

**Date:** 2026-12-11
**Status:** accepted

Database rules allow only the page owner (the user, and Claude acting as the user) to write map data.
Each viewer's collapsed nodes are private per-viewer state. The user's priorities arrive in M2.

**Why:** others look, the user steers.
