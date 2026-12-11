Status: ready-for-agent
Blocked by: 03

# 09: Session end: reminder hook

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** At the end of a session, a hook reads the session transcript. If Claude changed files or committed but wrote no map events, it asks Claude once to update the map before stopping. It never loops.

**Blocked by:** 03

- [ ] Reminder fires for a transcript with file changes or commits and no map events
- [ ] No reminder when map events were written, or when nothing changed
- [ ] No second reminder when the hook is already active
- [ ] Tested with sample transcripts
