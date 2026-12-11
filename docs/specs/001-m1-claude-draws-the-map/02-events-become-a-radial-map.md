Status: done
Blocked by: None

# 02: Tracer bullet: events become a radial map

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** Given a list of map events, the map page draws the project in the centre, a branch per subject, and tasks along each branch in creation order with status colours (to do grey, in progress blue, done green, blocked red, dropped greyed and struck through). Covers the fold for project set up, branch added, branch renamed, task added and task status changed; the radial layout; the page's loading (with a time limit), empty and error states; and redrawing when new events arrive. Built and tested against an in-memory stand-in for the platform database, so it does not wait for ticket 01. Includes the generator for the made-up fixture project (about 200 tasks over 10 branches).

**Blocked by:** None (can start immediately)

- [x] Fold tests: event lists in, map state out, for every event kind above, ordering, and malformed or unknown events skipped and counted
- [x] Layout is deterministic for the same input
- [x] Browser test with the stand-in database: centre, branches, tasks and status colours are drawn
- [x] A new event arriving while the page is open is drawn without a reload
- [x] Loading, empty ("no tasks yet") and error states are shown correctly
- [x] Event text containing markup is shown as text
- [x] The fixture generator produces a valid event list

## Comments

- Done. Fold, layout and page live in `page/`; tests in `test/` (`npm test`, 20 tests). The browser
  tests use a stand-in for the page database, modelled on the capability's documented types (runtime
  contract 0.2.110), in `test/support/stand-in-db.js`. The fixture project is `tools/fixture.js`.
- Event shape used by the fold: each event is one database record in the `events` collection; its
  record id is the event id, and its body has `type` and `at` (ISO 8601) plus the fields of its kind.
  Order is `at`, then id. Kinds so far: `project.setup` (name, description), `branch.added` (branch,
  name), `branch.renamed` (branch, name), `task.added` (branch, task, title, summary, status; status
  defaults to `todo`), `task.status` (task, status, note). Statuses: `todo`, `in-progress`, `done`,
  `blocked`, `dropped`.
