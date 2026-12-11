Status: ready-for-agent
Blocked by: 02

# 05: Blockers as red arrows

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** Tasks can be blocked by other tasks, also on other branches. Adds the blocked-by and unblocked events; the page draws each blocker as a red arrow from the blocking task to the blocked one and lists blockers on the task's card.

**Blocked by:** 02

- [ ] Fold handles blocked-by and unblocked events, including across branches
- [ ] The page draws a red arrow per active blocker, and removes it when unblocked
- [ ] Blockers are listed on the task's card (once ticket 04 exists; otherwise in the popup)
