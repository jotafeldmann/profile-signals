# CLAUDE.md: Profile Signals

The owner's defaults are in `~/.claude/CLAUDE.md`; this file holds only what is particular to this project.

- **The repository is public.** Never commit real LinkedIn content: no saved profile pages, screenshots of
  real profiles, names or URLs of real people. Test data is invented (`e2e/pages/profile.html`).
  Profiles J shares in chat are internal only: never in a commit, issue, PR, release note, tag message or any
  request to an outside service; describe the case with invented data instead.
- **Tests never reach LinkedIn** (ADR-006). New browser tests go through `e2e/fixtures.ts`, which refuses every
  web request except the synthetic profile routes.
- **`extension/` is exactly what ships**, plain JavaScript without a build (ADR-001). A new file there goes into
  `SHIPPED` in `scripts/package.ts` and, if Chrome loads it, into `manifest.json`.
- **Collection is automatic by default** (ADR-009, which supersedes ADR-002). Anything that opens LinkedIn's
  menus by itself runs only while `collection.automatic` is not `false`, or when the person clicked.
- **A version lives in two files**: `extension/manifest.json` and `package.json`. Releasing:
  docs/getting-started.md.
- **Before publishing, remind J to test locally** and wait for the go-ahead: load `extension/` from the branch
  in Chrome (**Load unpacked**, or reload it in `chrome://extensions`), reload LinkedIn, check a few real
  profiles, always including J's two test profiles, a "rare" one and a "famous" one (their URLs are in the
  agent's local memory, never in this public repository). The tests never reach LinkedIn (ADR-006), so only
  J's own Chrome shows a release works.
- A visual change needs `make test-visual-update` (Docker) and a look at the new images before committing.
