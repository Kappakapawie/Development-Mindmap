Status: ready-for-agent
Blocked by: 02

# 06: Collapse nodes per viewer

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** Branches stay expanded by default. Any viewer can collapse or expand any node; their choice is stored in their private area of the database, remembered between visits, and affects only their own view.

**Blocked by:** 02

- [ ] Collapsing a node hides what lies beyond it and shows that it is collapsed
- [ ] The choice survives a reload
- [ ] Two viewers with different collapsed nodes see different maps (tested with two stand-in viewers)
- [ ] A viewer who cannot write shared data can still collapse nodes
