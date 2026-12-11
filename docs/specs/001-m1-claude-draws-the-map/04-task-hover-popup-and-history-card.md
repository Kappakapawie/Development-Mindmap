Status: done
Blocked by: 02

# 04: Task details: hover popup and history card

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** Viewers hover over a task to see a popup with its title, status, summary and phase, and click it to open a card with its full history: every event for that task with date, event and note, and links to commits, specs and decisions. Adds the task-phase-set and task-note events to the fold.

**Blocked by:** 02

- [x] Fold handles phase-set and note events
- [x] Hovering a task shows the popup with title, status, summary and phase
- [x] Clicking a task opens the card with its history in order
- [x] Only links starting with `https://` are clickable; others are shown as text
- [x] Markup in any event text is shown as text

## Comments

- Done. New event kinds: `task.phase` (task, phase) and `task.note` (task, text, links: list of
  { label, url }). `task.added` may carry `phase`. Every event about a task is kept in its history.
- Also: tasks can be focused with the keyboard (popup on focus, Enter opens the card); on wide screens
  the map makes room for the open card instead of hiding under it.
