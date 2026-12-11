# Milestones

## M1: Claude draws the map

**Goals:** G1, G2, G3, G4, G6

**Done when:**

- While developing any project, Claude keeps that project's map current with no manual steps from the user.
- The map is radial: the project in the centre, branches for subjects (a feature, a unit, a system), and
  tasks along each branch in order, from creation to later changes such as balancing.
- Each task shows a status colour (to do, in progress, done, blocked), a hover popup with its details, and
  a card with its history linking to the commits and docs behind it.
- Branches stay expanded; a viewer can collapse selected nodes for themselves.
- After a real development session, the map shows everything Claude did and planned.
- Read-only.

**Spec:** `docs/specs/001-m1-claude-draws-the-map.md`

**Status:** in progress (1 of 12 tickets done)

## M2: The user steers it

**Goals:** G5

**Done when:**

- The user marks tasks or branches as next, soon or later in the map.
- Claude reads those priorities at the start of each session and picks its next work from them.
- A phase filter shows only the tasks of one phase (milestone).

**Status:** not started

## M3: Others see it, across projects

**Goals:** G1

**Done when:**

- Other people can view a project's map without editing it.
- An overview shows every project Claude tracks.

**Status:** not started
