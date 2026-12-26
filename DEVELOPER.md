# Developing Mue

How to run Mue, find your way around the code and debug it. See [CONTRIBUTING.md](CONTRIBUTING.md) for branches, commits, pull requests and releases, and [CLAUDE.md](CLAUDE.md) for a detailed description of each part of the code.

## Setup

You need [Git](https://git-scm.com/), [Bun](https://bun.sh/) 1.3 or newer and Node.js 22.22.2+, 24.15+ or 26+.

```bash
git clone https://github.com/mue/mue.git
cd mue
bun install
bun run dev
```

`bun run dev` opens Chrome with the extension loaded and reloads it as you edit. Use `bun run dev:firefox` for Firefox, or `bun run dev:web` for a normal web page. The web page is quickest for most work, but has no extension features such as browser search, sync or bookmarks.

## Code structure

```
src/
├── app/           # App shell, routes and modals
├── entrypoints/   # New tab page and background worker
├── features/      # One folder per widget or feature
├── components/    # Shared interface parts and settings controls
├── lib/           # Settings, storage, translations and requests
├── hooks/         # Shared React hooks
├── utils/         # Small helpers
├── config/        # Constants
├── i18n/          # Translations
├── assets/        # Images and icons
└── styles/        # Global styles
tests/e2e/         # Browser tests
tests/live/        # Daily check of Mue's own services
scripts/           # Build and translation scripts
wxt.config.ts      # Extension builds and manifests
vite.config.ts     # Web build
```

Unit tests sit next to the code they cover, as `*.test.ts`.

## Environment variables

You don't need any to develop Mue.

| Variable   | Used for                                           |
| ---------- | -------------------------------------------------- |
| `E2E_PORT` | The port browser tests use. 4173 when it isn't set |

The secrets for publishing to the stores are listed in `.github/workflows/release.yml`.

## Checks

CI runs these on every pull request:

```bash
bun run lint          # lint:fix fixes what it can
bun run format:check  # format fixes it
bun run typecheck
bun run test
bun run build
```

Browser tests need their browsers installed once with `bunx playwright install`:

```bash
bun run build
bun run test:e2e --project=chromium
```

Run `bun run translations` after adding, renaming or removing text in `src/i18n/locales/en-GB.json`. Don't edit the other languages, which come from [Weblate](https://hosted.weblate.org/projects/mue/).

### With a screen reader

Automated tests can't tell whether Mue makes sense when it is read aloud. Before a big release, spend ten minutes with VoiceOver and Safari, or NVDA and Firefox, without a mouse:

1. **New tab**: jump to the main landmark. The greeting, time, quote and buttons are read once each, with names that make sense.
2. **Search**: type something and press Enter.
3. **Settings**: open them from the button. The title is read, Tab stays inside, and Escape returns to the button.
4. **A setting**: change a switch, a dropdown and a slider. Each says its name and its new value.
5. **Moving**: reorder two todos with Space and the arrow keys. Each step says the position.
6. **Layout editor**: select a widget, change its position and undo it.
7. **Messages**: remove a pack. The message and its Undo are read, and Undo can be reached.
8. **Another language**: repeat step 3 in a language you know. Nothing is read in English.

Report what goes wrong with the screen reader, browser and step.

## Debugging

- **New tab page**: open the developer tools on a new tab as you would on any site.
- **Background worker**: in Chrome, open `chrome://extensions`, turn on Developer mode and choose "service worker" under Mue. In Firefox, open `about:debugging#/runtime/this-firefox` and choose Inspect.
- **Stored data**: settings are in extension storage, or `localStorage` in the web version. Your own images are in IndexedDB. All of them are under Application in Chrome and Storage in Firefox.
- **Starting again**: Reset in Mue's settings clears everything. Export your settings first if you want to keep them.
- **Types or packages look wrong after pulling**: run `bun install` again, which also regenerates WXT's types.
