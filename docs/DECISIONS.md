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
