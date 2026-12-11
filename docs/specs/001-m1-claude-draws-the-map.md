Status: ready-for-agent
Milestone: M1

# 001: M1, Claude draws the map

## Problem Statement

When Claude develops a medium or large project, the state of the work is spread over specs, tickets,
decision logs, session logs and commits. The user, and anyone else following the project, cannot see at a
glance what has been done, what is in progress, what is blocked and by what, or what is coming up. The
facts exist, but only in formats written for agents. Looking back at how one subject (a unit, a system)
changed over time means digging through files and git history.

## Solution

A Claude Code plugin that lets Claude keep a mind map of each project it works on, and a map page that
shows it.

While Claude works, it records each main task on the project's map: planned, started, done, blocked or
dropped, with links to the commits, specs and decisions behind it. Claude's normal workflow does not
change; the map is an extra view for people. The map page shows the project in the centre with a branch
for every subject, and tasks running outward along each branch in the order they were created, so the map
grows as the project does. Colours show status, a hover popup shows a task's details, a click opens its
full history, and red arrows show what blocks what. Each viewer can collapse the nodes they choose. In M1
the map is read-only.

## User Stories

1. As the user, I want to open one page and see my project as a radial map, so that I can see where the project stands without opening any markdown file.
2. As the user, I want the project in the centre of the map, so that I always know which project I am looking at.
3. As the user, I want one branch per subject (a unit, a system, a feature), so that I can follow everything that happened to that subject in one place.
4. As the user, I want tasks to run outward along a branch in the order they were created, so that done work sits near the centre and planned work at the tips.
5. As the user, I want every change to a subject to extend that subject's branch, so that, for example, a unit's creation and every later balancing change sit on the same line.
6. As the user, I want a task's status shown by colour (to do grey, in progress blue, done green, blocked red), so that I can scan progress in seconds.
7. As the user, I want dropped tasks greyed out and struck through, so that decided-against work stays visible without looking like open work.
8. As the user, I want to hover over a task and see a popup with its title, status, summary and phase, so that I can read details without leaving the map.
9. As the user, I want to click a task and see a card with its full history, so that I can go back and look at what changed and when.
10. As the user, I want each history entry to link to the commit, spec or decision behind it, so that I can trace any change back to its source.
11. As the user, I want blockers drawn as red arrows, also between branches, so that I can see why work is stuck.
12. As the user, I want branches to stay expanded by default, so that I see the whole map.
13. As a viewer, I want to collapse and expand any node myself, so that I can focus on what interests me.
14. As a viewer, I want my collapsed nodes remembered between visits, so that I don't have to redo them.
15. As a viewer, I want my collapsed nodes to affect only my own view, so that I don't change what others see.
16. As the user, I want the map to update while Claude works, so that it is current whenever I open it.
17. As the user, I want the map to show changes made while it is open, so that I don't need to reload.
18. As the user, I want Claude to record only main tasks, at the level I would report to a boss, so that the map is not flooded with small steps.
19. As the user, I want small work Claude finishes in one go recorded as one update when it is done, so that I see results, not noise.
20. As the user, I want Claude to keep working the way it normally does, so that the map never changes its workflow or the project's files.
21. As the user, I want Claude to read the map at the start of each session, so that it knows what is in progress and what is planned.
22. As the user, I want Claude reminded at the end of a session if it worked without updating the map, so that the map does not fall behind.
23. As the user, I want Claude to find a project's map by itself, so that I don't have to tell it where the map is each session.
24. As the user, I want Claude to offer to create a map for a project that has none, so that starting is one confirmation.
25. As the user, I want Claude to build a starting map from an existing project's docs and git log, so that a project with history does not start empty.
26. As the user, I want Claude to create a new branch only for a new subject, so that the map does not sprout duplicate branches.
27. As the user, I want a change that touches several subjects recorded as one task on each subject's branch, so that every branch tells its subject's complete story.
28. As the user, I want each task to carry its phase, so that the phase filter in M2 has the data it needs.
29. As the user, I want to install the plugin once and use it in any project, so that every project can have a map.
30. As the user, I want the plugin's instructions usable from a shared CLAUDE file, so that I can combine them with my own workflow rules.
31. As the user, I want only me (and Claude acting as me) to be able to change map data, so that viewers cannot alter the map.
32. As a viewer without write access, I want the page to work read-only, so that I can follow the project.
33. As the user, I want an empty map page to show a clear "no tasks yet" state, so that I know it works.
34. As the user, I want the page to say clearly when the data cannot be loaded, so that I don't mistake an error for an empty project.
35. As the user, I want a map of a few hundred tasks to stay readable, so that big projects still work.
36. As the user, I want the map pages of all my projects to run the same page version, so that features and fixes reach every map.
37. As the user, I want each map page titled after its project, so that I can find it in my artifact list.

## Implementation Decisions

- **Two deliverables:** a Claude Code plugin (map skill, session-start hook, session-end hook, map page
  source, event tools) and the map page it publishes, one claude.ai artifact per project
  (DECISIONS 0005, 0006).
- **First, check access:** before anything else is built, confirm that the user's local Claude Code can
  use the claude-artifacts tools: publish a page, declare a database, write and query records. If it
  cannot, stop and supersede DECISIONS 0006 with the repo-file fallback.
- **Event log data model (new in this spec):** the map's data is an append-only log of events. Writing to
  an existing database record needs a read for its version first (two tool calls), but creating a new
  record is one call. So Claude only ever creates new event records, and every map update is one tool
  call (G3). A task's history is its events (G6), and no single record grows without limit.
- **Event kinds:** project set up (name, description); branch added (id, name); branch renamed; task added
  (id, branch, title, summary, phase, status); task status changed (to do, in progress, done, blocked,
  dropped, with a note); task blocked by / unblocked (other task ids); task note (text and links); task
  phase set. Every event carries a timestamp and a sequence key so the order is total. Links are only
  rendered when they start with `https://`.
- **Fold module:** one module turns the event list into the current map state (project, branches in
  creation order, tasks per branch in creation order, statuses, blockers, history per task). It is
  pure, and the same module is used by the map page and by a small command-line summarizer that the map
  skill runs at session start on events exported from the database. Malformed or unknown events are
  skipped and counted, never fatal.
- **Layout module:** turns the folded map plus a viewer's collapsed set into positioned nodes, branch
  lines and blocker arrows, using d3's radial tree layout. Pure and deterministic for the same input.
- **Map page:** one HTML entry with plain JavaScript, d3 and SVG, no build step (DECISIONS 0009). It
  declares the database and viewer identity, subscribes to the events collection, folds, lays out and
  draws, and redraws when new events arrive. It shows loading, empty and error states, with a time limit
  on loading. All text from events is set as text, never as markup. The page carries a version number.
- **Database rules:** events are readable by viewers and writable only by the owner. Each viewer's
  collapsed nodes are stored in that viewer's private area (DECISIONS 0010).
- **Finding a map:** the map page for a project is the artifact titled `Mindmap: <project name>`, where
  the project name is the repo folder name. The skill finds it by title. If none exists, Claude offers to
  create one, then publishes the page source, declares its capabilities, writes the project-set-up event
  and builds the starting map.
- **Map skill rules:** record main tasks only, at boss level (the lightbulb rule, DECISIONS 0007); write an
  event when a main task is planned, started, done, blocked or dropped; a short piece of work done in one
  go is a single task-added event with status done; create a branch only for a new subject; a change
  across several subjects gets one task per subject's branch; add commit, spec and decision links as task
  notes; keep notes short; one write at a time.
- **Session start:** a hook tells Claude the project may have a map and that the map skill applies. The
  skill has Claude export the events and run the summarizer, which prints in-progress, blocked and to-do
  tasks per branch.
- **Session end:** a hook checks the session transcript. If Claude changed files or committed but wrote
  no map events, it asks Claude once to update the map before stopping. It never loops.
- **Page upgrades:** the skill compares the published page's version with the plugin's page source and
  republishes when the plugin's is newer.
- **Packaging:** this repo is both the plugin and a marketplace the user can install it from. The skill's
  instructions can also be pasted into a shared CLAUDE file.
- **Out-of-band:** the user controls who a map page is shared with, in claude.ai; the plugin never
  changes sharing.

## Testing Decisions

- Good tests check behaviour seen from outside: what the map shows for a given set of events, what the
  summarizer prints, what a hook decides. They never check internal structure.
- **Seam 1, the fold module:** event lists in, map state out. Covers ordering, every event kind, a task on
  each of several branches, blockers across branches, dropped tasks, malformed and unknown events.
- **Seam 2, the map page in a browser:** Playwright drives the page with the platform's database replaced
  by an in-memory stand-in seeded with events. Covers drawing, colours, hover popup, card with history and
  links, blocker arrows, collapse and its persistence per viewer, live redraw on a new event, the
  loading, empty and error states, and markup in event text shown as text.
- **Seam 3, the hooks:** hook input (including a fixture transcript) in, hook output out. Covers the
  reminder firing, not firing when events were written, and never firing twice.
- **Fixture project:** a made-up project with about 200 tasks over 10 branches, used by the fold and page
  tests and for a readability check by eye.
- **Manual acceptance:** one real development session with the plugin installed: the map is created,
  kept current with no manual steps, and at the end shows every main task with the right status and
  history (the M1 "done when").
- There is no prior test code in this repo; these tests set the patterns.

## Out of Scope

- Setting priorities in the map, Claude acting on them, and the phase filter (M2).
- Sharing settings and an overview across projects (M3).
- Automatic collapsing (backlog).
- Importing maps from doc layouts by parsing (backlog).
- Editing tasks or moving nodes in the page.
- Sub-task nodes.
- "Related" links between tasks.

## Further Notes

- **Open check for ticket 1:** the hooks and the summarizer need a runtime on the user's Windows machine.
  The plan assumes Node; ticket 1 confirms it next to the artifact-tools check.
- **Rate limits:** the database limits writes; one event per main-task change keeps well inside them.
- **Event-log size:** a busy project produces thousands of events. Reads page through them; if that gets
  slow, a later spec can add periodic snapshots.
- Risks and their mitigations are listed in the grill summary of 2026-12-11 and DECISIONS 0006–0010.
