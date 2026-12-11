Status: in-progress
Blocked by: 04, 05, 06

# 07: Readable at 200 tasks

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** With the made-up project of about 200 tasks over 10 branches, the map stays readable: spacing, label overlap, long branches and arrow clutter are tuned. Includes a browser test with the fixture and a screenshot for the user to check by eye.

**Blocked by:** 04, 05, 06

- [x] A browser test loads the 200-task fixture and checks that no task labels overlap
- [x] A screenshot of the fixture map is shared with the user
- [ ] The user confirms the map is readable

## Comments

- Seen while finishing ticket 02, with the fixture at 1200×800: labels are drawn horizontally, so on
  branches that run near-horizontal they overlap each other; branch labels crowd the centre; the whole
  map is scaled to fit, so at 200 tasks every label is too small to read. Likely needs zoom and pan,
  labels along the branch direction, and a minimum on-screen text size.
- Seen in ticket 05: an arrow between two tasks on the same branch makes a small awkward loop.
- Built: zoom and pan (wheel or pinch, drag, + / − / Fit buttons); dots and labels keep their
  on-screen size. Labels go in the first clear spot (outward side, above, below, inward side), most
  important first (branches, then in progress, blocked, to do, done, dropped); a label with no room
  is hidden until zooming makes room, and its task's popup still works. When the centre is crowded a
  branch's name moves to its outer tip. Same-branch blocker arrows bow out to one side.
- Waiting for the user to confirm the map is readable.
