Status: done
Blocked by: 02

# 05: Blockers as red arrows

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** Tasks can be blocked by other tasks, also on other branches. Adds the blocked-by and unblocked events; the page draws each blocker as a red arrow from the blocking task to the blocked one and lists blockers on the task's card.

**Blocked by:** 02

- [x] Fold handles blocked-by and unblocked events, including across branches
- [x] The page draws a red arrow per active blocker, and removes it when unblocked
- [x] Blockers are listed on the task's card (once ticket 04 exists; otherwise in the popup)

## Comments

- Done. New event kinds: `task.blocked` and `task.unblocked` (task, by: list of task ids). Blocking
  is separate from status: Claude also sets status `blocked` when work actually stops.
- Arrows bend toward the centre and sideways so they never run straight through the project.
