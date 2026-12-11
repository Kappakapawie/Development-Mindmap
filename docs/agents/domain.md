# Domain Docs

How the engineering skills consume this repo's domain documentation. Layout: **single-context**.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root.
- **`docs/DECISIONS.md`**: entries that touch the area you are about to work in. This repo has no
  `docs/adr/` (see DECISIONS 0002); wherever a skill says "ADR", read and write `docs/DECISIONS.md`.

If `GLOSSARY.md` does not exist yet, proceed silently. `/domain-modeling` creates it when terms get
resolved.

## Writing decisions

Append a numbered entry to `docs/DECISIONS.md` (Date, Status, decision, **Why**). Never edit old
entries; supersede them with a new one.

## Use the glossary's vocabulary

When your output names a domain concept (ticket title, refactor proposal, test name), use the term
as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary avoids. A missing term is a
signal: either you are inventing language, or there is a gap to note for `/domain-modeling`.

## Flag decision conflicts

If your output contradicts an entry in `docs/DECISIONS.md`, say so explicitly rather than silently
overriding it:

> _Contradicts DECISIONS 0007 (…), but worth reopening because…_
