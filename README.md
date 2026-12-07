# <img src="assets/logo.svg" alt="" width="34" align="top" /> Pipes

Chrome (Manifest V3) extension to watch **GitHub Actions** and **GitLab CI/CD**
pipeline status across the repos you care about, at a glance, without leaving a
tab open on the pipelines page. **Loud when the default branch breaks.**

[![Install for Chrome](https://img.shields.io/badge/Chrome-Install-3194FC?logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/pipes-watch-your-cicd-pip/aoijidjpiiphnblbeddcmmfkbdildnpl?utm_source=github)
[![Install for Firefox](https://img.shields.io/badge/Firefox-Install-3194FC?logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/firefox/addon/pipes/?utm_source=github)

> Status: **published** on the Chrome Web Store and Firefox Add-ons. See
> [How I built it](https://feedmypixel.com/pipes) for the story behind it.

## Contents

- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Docs](#docs)
- [Develop](#develop)
- [Release](#release)
- [Tokens](#tokens)
- [Notes](#notes)
- [Licence](#licence)

---

## What it does

- **Watches multiple accounts**: GitHub and GitLab, including self-hosted /
  Enterprise instances (custom origins, permission requested at runtime).
- **Pick repos from the API**: no hand-entered IDs; check the ones to watch.
- **Notifies on transitions only**: re-polling the same failure stays quiet.
  - **Default-branch failure → loud** (sticky, high-priority notification).
  - An open PR/MR's checks failing → normal toast. Recovery (red → green) → optional toast.
- **Badge**: toolbar count of currently-failing pipelines.
- **Two surfaces**: a popup for a quick glance, a side panel to keep open while
  you work. Both share one live-updating status list.
- **Read-only.** GitLab `read_api`; GitHub a read-only (fine-grained) token.
  Stored in `chrome.storage.local`, never synced, never logged.

---

## Architecture

Svelte 5 + Vite + [`@crxjs/vite-plugin`](https://crxjs.dev) + TypeScript, MV3.

```
src/
├── manifest.config.ts        # typed MV3 manifest (crxjs)
├── providers/                # normalize GitHub & GitLab into one model
│   ├── types.ts              #   Account, Repo, Pipeline, Change, Provider interface
│   ├── github.ts             #   GitHub Actions runs + open pulls
│   ├── gitlab.ts             #   GitLab pipelines + open merge requests
│   └── index.ts              #   registry + host helpers
├── lib/
│   ├── storage.ts            # typed chrome.storage wrappers + change subscribe
│   ├── group.ts              # owner/repo grouping + status view model
│   ├── live-port.ts          # keep-alive port that drives the live poll loop
│   ├── notify.ts             # notifications + toolbar badge
│   └── components/           # shared Svelte UI (RepoCard, ChangeRow, …)
├── background/
│   ├── service-worker.ts     # alarm + live-port loop, messages, lifecycle
│   └── poll.ts               # fetch → join status → diff vs snapshot → announce
├── popup/                    # glance UI
├── sidepanel/                # persistent UI
└── options/                  # accounts, repo picker, settings
```

**Data flow:** options writes `accounts` + `watchedRepos` + `settings` to `chrome.storage.local`.
The service worker polls (a `chrome.alarms` interval, or a ~10s loop while a panel is open), and per
repo fetches the **default-branch run + open PRs/MRs**, joins each PR/MR to its pipeline status by
head ref, diffs against the stored `snapshots`, fires notifications on transitions, and writes fresh
snapshots. The popup and side panel subscribe to `snapshots` and live-update.

Nothing is sent anywhere except your configured GitHub/GitLab hosts.

---

## Docs

- [`docs/faq.md`](docs/faq.md) — freshness (GitHub's ~60s cache), rate limits, token scopes, notifications.
- [`docs/releasing-to-chrome-web-store.md`](docs/releasing-to-chrome-web-store.md) — Chrome listing, submission, and the release flow (`pnpm release` → tag → automated draft upload).
- [`docs/releasing-to-firefox.md`](docs/releasing-to-firefox.md) — Firefox / AMO: dev account, API keys, `pnpm build:firefox`, `web-ext run`, and the AMO release.
- [`docs/chromewebstore.md`](docs/chromewebstore.md) — Chrome store listing source of truth (copy, permission justifications, data disclosure, assets).
- [`docs/addons-mozilla.md`](docs/addons-mozilla.md) — Firefox / AMO listing source of truth (fields, license, categories, reviewer notes).
- [`docs/marketing.md`](docs/marketing.md) — distribution + launch notes (channels, messaging, owned-channel plan).
- [`docs/screenshots.md`](docs/screenshots.md) — refreshing the store screenshots (`pnpm capture` → `pnpm frame` from a curated mock scene).
- [`docs/notifications.md`](docs/notifications.md) — when notifications fire + platform limits.
- [`docs/accessibility.md`](docs/accessibility.md) — WCAG 2.1 AA, the `/a11y-sweep` audit, axe-core setup.
- [`docs/README.md`](docs/README.md) — docs index (+ engineering principles, WIP).
- Styling (tokens, theming): [`src/lib/styles/README.md`](src/lib/styles/README.md).

---

## Develop

```sh
pnpm install
pnpm dev             # crxjs + Vite, HMR for the UI
pnpm build           # → dist-chrome/
pnpm build:firefox   # → dist-firefox/
pnpm check           # svelte-check / type-check
pnpm lint            # prettier --check + eslint
pnpm test            # vitest unit tests
pnpm security-audit  # pnpm audit (moderate+)
pnpm icons           # regenerate icons from scripts/generate-icons.mjs
```

### Load it into Chrome

1. `pnpm dev` (builds `dist-chrome/` and watches with hot reload).
2. `chrome://extensions` → toggle **Developer mode** (top right).
3. **Load unpacked** → select the **`dist-chrome/`** folder.

Edit a Svelte surface and it **hot-reloads** live; service-worker changes auto-reload
via crxjs. After pulling new deps or editing the manifest, hit the **reload** icon on
the extension card.

### Load it into Firefox

`pnpm build:firefox` then `pnpm exec web-ext run -s dist-firefox` launches Firefox with the extension
loaded. The persistent dashboard is the **sidebar** on Firefox (not a side panel). Full setup +
release: [`docs/releasing-to-firefox.md`](docs/releasing-to-firefox.md).

### Viewing each surface

Each surface is an HTML page, reachable two ways: loaded into Chrome (with real
`chrome.*` APIs), or as a dev-server URL in a plain browser tab (for pure-UI work).

**Loaded into Chrome** (the real thing, `chrome.*` available):

- **Popup**, click the Pipes toolbar icon.
- **Side panel**, the button in the popup.
- **Options**, right-click the toolbar icon → **Options**.

**Dev-server URLs** (`pnpm dev` running):

| Surface            | URL                                                                                              | Renders in a plain tab?                  |
| ------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| Component showcase | [http://localhost:5173/src/showcase/](http://localhost:5173/src/showcase/)                       | ✅ yes — no `chrome.*`, best for styling |
| Popup              | [http://localhost:5173/src/popup/index.html](http://localhost:5173/src/popup/index.html)         | shell only                               |
| Side panel         | [http://localhost:5173/src/sidepanel/index.html](http://localhost:5173/src/sidepanel/index.html) | shell only                               |
| Options            | [http://localhost:5173/src/options/index.html](http://localhost:5173/src/options/index.html)     | shell only                               |

The real surfaces call `chrome.storage` / `alarms`, which are **undefined in a plain
tab**, so the shell loads but storage-driven content is empty. Load unpacked for the
full surface. (Loaded, the same pages live at `chrome-extension://<id>/src/...`.)

**Themes**, follows OS light/dark automatically; dev-only console override
`pipesTheme('dark' | 'light' | 'auto')` (never shipped).

---

## Release

Two steps: cut a version locally, then a pushed tag auto-uploads a **draft** to the Chrome Web
Store. You still click **Publish** in the dashboard — CI automates the upload, not the going-live.

```sh
nvm use
pnpm release                       # commit-and-tag-version: picks the next semver from the
                                   # conventional commits, bumps package.json, writes CHANGELOG.md,
                                   # commits chore(release): X.Y.Z, tags vX.Y.Z
git push --follow-tags origin main # pushing the tag triggers .github/workflows/release.yml
```

`fix:` → patch, `feat:` → minor, `feat!:` / `BREAKING CHANGE` → major. Preview with
`pnpm release --dry-run`. The manifest tracks `package.json`, so the bump flows into the build with
no second edit. The tag fires the [release workflow](.github/workflows/release.yml), which builds,
zips, and draft-uploads via `chrome-webstore-upload-cli` (gated on the `CWS_*` secrets, already set).

Full detail — the one-time CWS/OAuth setup, the secrets, and the dashboard steps — is in
[`docs/releasing-to-chrome-web-store.md`](docs/releasing-to-chrome-web-store.md).

**Firefox / AMO** ships from the same codebase (`pnpm build:firefox` → `dist-firefox/`); account
setup, `web-ext`, and the AMO release are in
[`docs/releasing-to-firefox.md`](docs/releasing-to-firefox.md).

---

## Tokens

| Provider | Scope                                                     | Header                  |
| -------- | --------------------------------------------------------- | ----------------------- |
| GitLab   | `read_api` (covers pipelines + merge requests)            | `PRIVATE-TOKEN`         |
| GitHub   | fine-grained: **Actions: Read** + **Pull requests: Read** | `Authorization: Bearer` |

Pipes shows each repo's default branch plus its open PRs/MRs with their pipeline status, all from
the **Actions runs** API (**Actions: Read**) keyed by the PR head SHA, plus the PR list
(**Pull requests: Read**). No **Contents** or **Checks** scope is needed — closed PRs drop off on
their own, so there are no merged/deleted-branch ghosts to filter.

Add accounts in the options page; each token is validated against the host before
it's saved. For a client/employer instance, confirm storing an instance token in a
browser extension fits their security policy, and prefer a short expiry.

**Self-hosted / Enterprise:** enter the full origin when adding the account. The
extension requests host permission at runtime (`optional_host_permissions` +
`chrome.permissions.request()`), so no manifest edit is needed.

---

## Notes

- MV3 service workers are ephemeral: polling is `chrome.alarms`-driven and all
  state (snapshots, seen-status) lives in `chrome.storage`, never memory.

## Bugs and feedback

[Open an issue](https://github.com/feedmypixel/pipes/issues) — bug reports and feature requests
both welcome. Privacy questions: [the privacy policy](https://feedmypixel.com/pipes/privacy), or
pipes@feedmypixel.com.

## Licence

Proprietary — all rights reserved. See [`LICENSE`](LICENSE). The source is public for reference
only; it is not open source and grants no right to copy, modify, or redistribute it.

The **Pipes name, logo and store listings** are feedMyPixel's too.
