# Development Mindmap

A Trello-like project tracker shaped as a mind map, for medium and big software projects.

## Vision

Big projects lose their shape. Milestones, specs, tickets and the dependencies between them live in
separate files, and nobody, human or agent, sees the whole picture at once. Development Mindmap draws
that picture: one map that shows how everything is connected, from the project down to the single
ticket, with the cross-links between them.

The key point: **it lives inside Claude.** The tool is installed in Claude and used while Claude
develops a project. Claude updates and maintains the map as it works, so the user can always see
what is going on: what is done, what is in progress, what is blocked and by what.

## Data sources

Projects that follow the user's workflow already keep the raw material for the map:

- `docs/MILESTONES.md`: milestones with goals, "done when" and status
- `docs/specs/NNN-slug.md`: specs
- `docs/specs/NNN-slug/NN-slug.md`: tickets, with `Status:` and `Blocked by:` lines at the top
- `docs/BACKLOG.md`, `docs/DECISIONS.md`, `docs/SESSION_LOG.md`

## Status

Pre-M1. Requirements are being settled; no product code yet. See `docs/GOALS.md` and
`docs/MILESTONES.md`.

## Repo layout

- `docs/`: goals, milestones, design, decisions, backlog, session log
- `docs/specs/`: specs and their tickets (the issue tracker)
- `docs/agents/`: how agent skills use this repo
- `.claude/skills/`: agent skills used to develop this project
