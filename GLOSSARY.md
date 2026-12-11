# Glossary

**Map**: one project's mind map, held in its own artifact page. _Avoid:_ board, chart.

**Map page**: the claude.ai artifact page that shows a map and holds its data in the page's database.

**Project**: the piece of software the map describes. Sits in the centre of the map.

**Branch**: a subject of the project (a unit, a system, a feature) drawn as a line out from the centre.
Every task about that subject sits on it. _Avoid:_ category, epic.

**Task**: one main piece of work at boss level, roughly a ticket. A node on a branch.
_Avoid:_ card, note, sub-task.

**Status**: where a task stands: to do, in progress, done, blocked, dropped.

**Blocker**: a task that must be done before another can continue. The only link across branches.

**Phase**: the milestone a task belongs to (for example "M2"). Used by the phase filter in M2.

**Priority**: the user's ranking of a task or branch: next, soon, later. Used from M2.

**Event**: one append-only record of something that happened to the map: a branch or task added, a
status changed, a note. The map is built from its events.

**History**: the events of one task, shown on its card, with links to commits, specs and decisions.

**Starting map**: the map Claude builds once from an existing project's docs and git log.

**Map skill**: the skill that tells Claude when and how to update the map.

**Owner**: the user who owns a map page. Only the owner writes map data.

**Viewer**: anyone who opens a map page. Viewers read; each keeps their own collapsed nodes.
