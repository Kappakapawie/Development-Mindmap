Status: ready-for-agent
Blocked by: None

# 02: Tracer bullet: events become a radial map

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** Given a list of map events, the map page draws the project in the centre, a branch per subject, and tasks along each branch in creation order with status colours (to do grey, in progress blue, done green, blocked red, dropped greyed and struck through). Covers the fold for project set up, branch added, branch renamed, task added and task status changed; the radial layout; the page's loading (with a time limit), empty and error states; and redrawing when new events arrive. Built and tested against an in-memory stand-in for the platform database, so it does not wait for ticket 01. Includes the generator for the made-up fixture project (about 200 tasks over 10 branches).

**Blocked by:** None (can start immediately)

- [ ] Fold tests: event lists in, map state out, for every event kind above, ordering, and malformed or unknown events skipped and counted
- [ ] Layout is deterministic for the same input
- [ ] Browser test with the stand-in database: centre, branches, tasks and status colours are drawn
- [ ] A new event arriving while the page is open is drawn without a reload
- [ ] Loading, empty ("no tasks yet") and error states are shown correctly
- [ ] Event text containing markup is shown as text
- [ ] The fixture generator produces a valid event list
