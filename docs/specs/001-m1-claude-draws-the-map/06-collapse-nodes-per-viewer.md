Status: done
Blocked by: 02

# 06: Collapse nodes per viewer

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** Branches stay expanded by default. Any viewer can collapse or expand any node; their choice is stored in their private area of the database, remembered between visits, and affects only their own view.

**Blocked by:** 02

- [x] Collapsing a node hides what lies beyond it and shows that it is collapsed
- [x] The choice survives a reload
- [x] Two viewers with different collapsed nodes see different maps (tested with two stand-in viewers)
- [x] A viewer who cannot write shared data can still collapse nodes

## Comments

- Done. Click a branch to collapse or expand it; a task's card has "Collapse what's beyond" /
  "Expand what's beyond". A collapsed node shows "+N" for the tasks it hides.
- Saved per viewer in `data/users/<viewer id>/view` as { collapsed: ['b:<branch id>', 't:<task id>'] }.
  Needs the page to declare `user: {}` next to `db` and the rule
  `{ path: "data/users/{self}", write: "interact" }` (ticket 03). A viewer with no id or without write
  access (Viewer, Commenter) can still collapse; it lasts for the visit only.
- Arrows from or to a hidden task are not drawn.
