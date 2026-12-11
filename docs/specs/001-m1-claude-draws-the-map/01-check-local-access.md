Status: ready-for-agent
Blocked by: None

# 01: Check access from the user's local Claude Code

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** The user runs a short checklist in a local Claude Code session on their Windows machine and learns whether the map can live in an artifact page. The checklist publishes a throwaway test page that declares a database, writes a record with the claude-artifacts tools, reads it back, and checks that Node is available to run hooks and the summary script. The result is recorded in `docs/DECISIONS.md`: either DECISIONS 0006 stands, or a new entry supersedes it with the repo-file fallback. **Needs the user:** this cannot run from a cloud session.

**Blocked by:** None (can start immediately)

- [ ] A checklist the user can follow in a local session, in this ticket's Comments or a doc it links to
- [ ] The test page is published, declares a database, and a record written by Claude is read back
- [ ] Node's presence and version on the user's machine are recorded
- [ ] The outcome is recorded in `docs/DECISIONS.md` (0006 confirmed, or superseded with the fallback)
- [ ] The test page is deleted afterwards, with the user's confirmation
