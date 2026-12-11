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

## How it works

- **Claude writes the map as it works.** Each task it plans, starts, finishes or finds blocked becomes a
  node on the map, linked to the spec, commit or decision that holds the details.
- **It works on any project.** No doc layout is required; Claude keeps its normal workflow and the map is
  an extra view on top of it, made for people.
- **The map is radial.** The project sits in the centre. Branches are subjects (a feature, a unit, a
  system), and every change to a subject extends its branch, so its whole history is in one place.
- **The user steers.** The user sets priorities in the map and Claude picks its next work from them.

![Sketch of the radial map](docs/images/sketch-01-radial-map.png)

## Status

Pre-M1. Requirements are being settled; no product code yet. See `docs/GOALS.md` and
`docs/MILESTONES.md`.

## Repo layout

- `docs/`: goals, milestones, design, decisions, backlog, session log
- `docs/specs/`: specs and their tickets (the issue tracker)
- `docs/agents/`: how agent skills use this repo
- `.claude/skills/`: agent skills used to develop this project
