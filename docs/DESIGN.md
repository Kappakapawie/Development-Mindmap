# Design

See `GLOSSARY.md` for terms and `docs/DECISIONS.md` for the reasons behind them. The M1 spec is
`docs/specs/001-m1-claude-draws-the-map.md`.

![Sketch of the radial map](images/sketch-01-radial-map.png)

## Architecture

Two parts, joined by a map page's database:

1. **The plugin**, installed in Claude Code:
   - **Map skill**: when to update the map (boss-level task changes), how to write events, how to find a
     project's map page, how to build a starting map, how to read the map at session start.
   - **Session-start hook**: tells Claude this project has a map and to read it.
   - **Session-end hook**: reminds Claude when it changed code in a session but wrote no map events.
   - **Map page source**: the HTML file Claude publishes as each project's map page.
2. **The map page**, one claude.ai artifact per project, titled `Mindmap: <project name>`. It declares a
   database and per-viewer identity, reads the project's events, and draws the map.

```
Claude Code session ──(map skill)──► claude-artifacts tools ──► map page database
       ▲                                                             │
   hooks remind                                                      ▼
                                                    map page draws the radial map for viewers
```

## Data model (proposed in spec 001)

The map is an **append-only event log**. Claude only ever creates new event records: one tool call, no
read-before-write. The page folds the events into the current map.

- Events: project set up, branch added or renamed, task added, task status changed, task blocked by /
  unblocked, task note (with links), task phase set.
- A task's history is its events.
- Per-viewer state (collapsed nodes) lives in each viewer's private area of the database.
- Only the owner may write events.

## User interface

- Radial layout: project in the centre, branches outward, tasks along each branch in creation order.
- Status colours: to do grey, in progress blue, done green, blocked red, dropped greyed and struck through.
- Hover: popup with title, status, summary, phase. Click: card with full history and links.
- Blockers: red arrows, also across branches.
- Branches stay expanded; a viewer can collapse any node for themselves.
- Read-only in M1.
