Status: ready-for-agent
Blocked by: None

# 01: Check access from the user's local Claude Code

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** The user runs a short checklist in a local Claude Code session on their Windows machine and learns whether the map can live in an artifact page. The checklist publishes a throwaway test page that declares a database, writes a record with the claude-artifacts tools, reads it back, and checks that Node is available to run hooks and the summary script. The result is recorded in `docs/DECISIONS.md`: either DECISIONS 0006 stands, or a new entry supersedes it with the repo-file fallback. **Needs the user:** this cannot run from a cloud session.

**Blocked by:** None (can start immediately)

- [ ] A checklist the user can follow in a local session, in this ticket's Comments or a doc it links to
- [ ] The test page is published, declares a database, and a record written by Claude is read back
- [ ] Node's presence and version on the user's machine are recorded
- [ ] The outcome is recorded in `docs/DECISIONS.md` (0006 confirmed, or superseded with the fallback)
- [ ] The test page is deleted afterwards, with the user's confirmation

## Checklist

Run this on your Windows machine, in a **local** Claude Code session opened in any folder (for example
`C:\Claude\scratch`). Steps 1 and 2 are for you; steps 3 to 6 are a prompt you paste into that session.
Then paste the results (the table at the end) into this conversation.

### 1. Node (you)

In a terminal:

```
node --version
where node
claude --version
```

Pass: Node 18 or newer, found on the PATH. If Node is missing, note it; the hooks and summary script
need it, and we either install it or pick another runtime.

### 2. Artifact tools present (you)

In the local Claude Code session, run `/mcp` and look for **claude-artifacts** (it may be listed among
claude.ai connectors). Pass: it is listed and connected. If it is missing, stop here and report it: that
is the fallback case (DECISIONS 0006).

### 3–6. Paste this prompt into the local session

```
This is an access check for the Development Mindmap project. Use the claude-artifacts tools only.
Report each step as PASS or FAIL with the error text, and do not retry a step more than once.

3. Publish a new private artifact page titled "Mindmap access check" with icon "map". The page is a
   minimal HTML document (<!DOCTYPE html>, a <title>, and a <p> saying "Access check"). Report the slug
   and url.
4. Declare its capabilities as exactly:
   {"db": {"rules": [
      {"path": "", "read": "view", "write": "owner"},
      {"path": "data/users/{self}", "write": "interact"}
    ]}, "user": {}}
5. With db_write, create the document events/check-0001 with
   {"type": "project.setup", "at": "<now as ISO 8601>", "name": "Access check"}.
   Then, as a separate call, try to create events/check-0002 with the same body using asLevel "interact".
   Expected: the first write succeeds, the second is refused.
6. With db_query on the collection "events", read the documents back and show them.

Finally, report the results as a table: step, PASS/FAIL, note. Then ask me whether to delete the
"Mindmap access check" artifact, and delete it only if I say yes.
```

### Results to paste back

| Check | Result | Note |
|-------|--------|------|
| 1. Node version and path | | |
| 1. Claude Code version | | |
| 2. claude-artifacts listed in /mcp | | |
| 3. Publish page | | |
| 4. Declare db + user | | |
| 5. Owner write succeeds | | |
| 5. Write as interact refused | | |
| 6. Read back | | |
