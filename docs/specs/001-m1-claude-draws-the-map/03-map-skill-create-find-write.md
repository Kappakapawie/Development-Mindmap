Status: ready-for-agent
Blocked by: 01, 02

# 03: Map skill: create, find and write to a project's map

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** The plugin can be installed from this repo, which is also its marketplace. With it, Claude finds the project's map page by its title, `Mindmap: <project name>` (the repo folder name), or offers to create one: it publishes the map page, declares the database and viewer identity, sets rules so only the owner writes events and each viewer has a private area, and writes the project set-up event. While working, Claude records main tasks by the boss-level (lightbulb) rule, one event per change: planned, started, done, blocked, dropped; a short job done in one go is one task-added event with status done; a new branch only for a new subject; a change across several subjects gets one task per subject's branch; one write at a time. The skill's instructions are written so they can be pasted into a shared CLAUDE file.

**Blocked by:** 01, 02

- [ ] The plugin installs from this repo in a local Claude Code session
- [ ] Claude finds an existing map page by title, and offers to create one when none exists
- [ ] A created page declares the database and viewer identity, with owner-only writes for events (checked by writing as a lower role and being refused)
- [ ] The skill states the boss-level rule with the lightbulb example, the branch rule and the multi-subject rule
- [ ] Demo: in a real session Claude creates a map, adds a task, changes its status, and both show up on the page
