# Issue tracker: Local Markdown in docs/specs/

Specs and tickets for this repo live as markdown files under `docs/specs/` (see DECISIONS 0001).
Do not use GitHub Issues or `.scratch/`.

## Conventions

- One spec per file: `docs/specs/NNN-slug.md`, numbered from `001`.
- Its tickets live in a directory of the same name: `docs/specs/NNN-slug/NN-slug.md`, numbered from
  `01` in dependency order (blockers first). One ticket per file, never a combined tickets file.
- Every ticket starts with these two lines:

  ```
  Status: ready-for-agent|in-progress|done|wontfix
  Blocked by: NN, NN|None
  ```

- A spec carries a `Status:` line at the top as well.
- Comments and history append to the bottom of the file under a `## Comments` heading.

## When a skill says "publish to the issue tracker"

- A spec: create `docs/specs/NNN-slug.md` with the next free number.
- Tickets: create `docs/specs/NNN-slug/NN-slug.md` files for the spec they belong to.

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the number.

## Closing work

Set the ticket's `Status:` to `done` (or `wontfix`) and commit. A spec is done when all its tickets
are `done` or `wontfix`; update its `Status:` and `docs/MILESTONES.md`.

## Triage roles

- `ready-for-agent`: fully specified, an agent can pick it up
- `in-progress`: claimed; someone is working on it
- `done`: finished
- `wontfix`: will not be done
