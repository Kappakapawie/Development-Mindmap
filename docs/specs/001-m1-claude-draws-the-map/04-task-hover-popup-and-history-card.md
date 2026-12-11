Status: ready-for-agent
Blocked by: 02

# 04: Task details: hover popup and history card

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** Viewers hover over a task to see a popup with its title, status, summary and phase, and click it to open a card with its full history: every event for that task with date, event and note, and links to commits, specs and decisions. Adds the task-phase-set and task-note events to the fold.

**Blocked by:** 02

- [ ] Fold handles phase-set and note events
- [ ] Hovering a task shows the popup with title, status, summary and phase
- [ ] Clicking a task opens the card with its history in order
- [ ] Only links starting with `https://` are clickable; others are shown as text
- [ ] Markup in any event text is shown as text
