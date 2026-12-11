Status: ready-for-agent
Blocked by: 02, 03

# 08: Session start: Claude reads the map

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** At the start of a session, a hook tells Claude the project may have a map and that the map skill applies. The skill has Claude export the project's events and run a summary script, built on the same fold as the page, which prints the in-progress, blocked and to-do tasks per branch.

**Blocked by:** 02, 03

- [ ] The summary script prints in-progress, blocked and to-do tasks per branch for the fixture's events
- [ ] The script uses the same fold module as the page
- [ ] The session-start hook outputs its pointer, tested with sample hook input
- [ ] The skill describes the session-start steps
