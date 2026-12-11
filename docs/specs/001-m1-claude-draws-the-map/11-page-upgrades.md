Status: ready-for-agent
Blocked by: 03

# 11: Page upgrades

Spec: `docs/specs/001-m1-claude-draws-the-map.md`

**What to build:** The map page carries a version number. The skill compares the published page's version with the plugin's page source and republishes when the plugin's is newer, keeping the page's data and sharing.

**Blocked by:** 03

- [ ] The page shows its version
- [ ] The skill republishes an outdated page and leaves an up-to-date one alone
- [ ] Events and sharing are unchanged after a republish
