Status: ready-for-agent
Blocked by: 03

# 10: Starting map for an existing project

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** When Claude creates a map for a project that already has history, it builds a starting map once from that project's docs and git log: one branch per subject, main tasks at boss level, done work marked done, with links to commits and docs.

**Blocked by:** 03

- [ ] The skill describes how to build the starting map, at boss level and one branch per subject
- [ ] Tried on this repo: the starting map shows its work so far, and the user agrees it is at the right level
