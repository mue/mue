# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What is Mue?

Mue is a browser extension (Chrome, Firefox, Safari) that replaces the new tab page with a customizable dashboard featuring widgets like clock, weather, quotes, greetings, quick links, and backgrounds. Built with React 19, WXT (Vite 8), TypeScript and Manifest V3.

## Commands

```bash
bun install              # Install dependencies (always use bun, never npm/yarn)
bun run dev              # WXT dev build, launches Chrome with the extension loaded
bun run dev:firefox      # Same, in Firefox
bun run dev:web          # Web build dev server (no extension APIs)
bun run dev:host         # Web dev server exposed on network
bun run build            # Web build (dist/) plus Chrome, Firefox and Safari extension builds
bun run typecheck        # tsc --noEmit
bun run lint             # oxlint
bun run lint:fix         # Auto-fix lint issues
bun run format           # Format with oxfmt (format:check in CI)
bun run translations     # Sync all locale files from en_GB.json base
bun run translations:percentages  # Update translation completion stats
bun run translations:unused       # Find unused translation keys
```

Build outputs: `build/chrome-mv3/`, `build/firefox-mv3/`, `build/safari-mv3/` (copied into `safari/Mue Extension/Resources/`), the zips `build/chrome-<version>.zip` and `build/firefox-<version>.zip`, and `dist/` for the web build. `wxt.config.ts` generates each browser's manifest, taking the version from `package.json`. `vite.config.ts` is only the web build.

E2E tests use Playwright against a preview of the web build (port 4173, started for you unless one is already running; set `E2E_PORT` to change it):

```bash
bun run test:e2e          # Run headlessly
bun run test:e2e:ui       # Open the Playwright UI
bun run test              # Unit tests (Vitest)
```
Tests live in `e2e/` and run in Chromium, Firefox and WebKit (`bunx playwright install firefox webkit` once; `--project=chromium` for one browser). `e2e/extension.spec.ts` is Chromium only and loads `build/chrome-mv3`, so run `bun run build` first or it is skipped.
Tests live in `e2e/`. `e2e/extension.spec.ts` loads `build/chrome-mv3`, so run `bun run build` first or it is skipped.

## Architecture

### Bootstrap Flow

1. `src/entrypoints/newtab/main.jsx` - Initializes i18n from localStorage language, sets up Sentry, runs data migrations, exposes global `window.t()`, renders `<RouterProvider router={router} />`
2. `src/router/` - Hash-based router (`createHashRouter`) required for extension compatibility (no physical file routing). `RouterBridge.ts` handles modal deep-linking.
3. `src/App.jsx` - `useAppSetup()` checks first-run state, calls `loadSettings()` (which applies theme, fonts, custom CSS to the DOM), listens for EventBus `'refresh'` events. Renders: `<TranslationProvider>` → `<Background>` + `<CustomWidgets>` + `<Widgets>` + `<Modals>`

### State Management (no Redux/Zustand)

All persistent state lives in **localStorage**. Components read from localStorage on mount and re-read when they receive EventBus refresh events. The only React Context is `TranslationContext` for i18n.

- `localStorage.getItem('key') === 'true'` is the standard boolean check pattern
- Settings changes write to localStorage, then emit `EventBus.emit('refresh', 'category')` to notify widgets
- `src/utils/settings/load.js` applies localStorage settings to the DOM (theme classes, injected style elements for custom fonts/CSS)

### EventBus (`src/utils/eventbus.js`)

Static class wrapping DOM CustomEvents. Primary communication mechanism between settings UI and widgets.

Key events:

- `'refresh'` with payload: `'quote'`, `'greeting'`, `'background'`, `'widgets'`, `'clock'`, `'other'` - triggers widget reload
- `'languageChange'` with `{language: 'en_GB'}` - switches locale
- `'modal'` with `'openMainModal'` - opens settings modal

Pattern: register in `useEffect`, clean up with `EventBus.off()` on unmount.

### Feature Organization (`src/features/`)

Each feature (background, time, quote, greeting, weather, search, quicklinks, message, navbar, stats, marketplace, welcome, helpers, modals) follows this structure:

```
feature/
├── index.jsx           # Main component
├── options/index.jsx   # Settings panel UI
├── hooks/              # Feature-specific hooks (useQuoteState, useQuoteLoader, etc.)
├── components/         # Subcomponents
└── api/                # Data fetching/processing
```

### Styling

Components are styled with Tailwind utilities in their markup (preflight is off, so native buttons need `border-0 bg-transparent text-inherit`). Theme colours are CSS variables in `src/styles/tailwind.css`, which also defines the shared `glass`, `glass-button` and `spinner` utilities. Class strings reused across components (settings titles and subtitles, empty states, small and add modals) are exported from `components/classes`. Plain CSS in `src/styles/` covers what markup can't: `base.css` (global elements, fonts, keyframes) and `vendor.css` (react-modal, react-toastify and the colour picker). That CSS is unlayered, so it beats utilities; use `!` to override it.

The `misc` feature is special - it contains the modal system (`modals/Modals.jsx`), widget layout (`CustomWidgets.jsx`, `views/Widgets.jsx`), and the settings view (`views/Settings.jsx`).

### Modal & Settings System

`Modals.jsx` orchestrates four modals (main, welcome, update, apps). The main modal has three tabs: Settings, Discover (marketplace), Library. Deep-linking via URL hash: `#settings/appearance/fonts`, `#discover/quote_packs`.

### Global Variables (`src/config/variables.js`)

Singleton object holding `language` (i18n instance), `languagecode`, `stats`, and `constants`. Mutated during initialization. `variables.getMessage()` is dynamically set by TranslationContext.

### Hooks

- `useFrequencyInterval()` - configurable update intervals with visibility-aware pause/resume
- `useT()` / `useTranslation()` - access translation function from context

### Path Aliases (defined in `scripts/aliases.ts`)

Use these instead of relative imports: `@/`, `components/`, `contexts/`, `hooks/`, `assets/`, `config/`, `features/`, `lib/`, `translations/`, `utils/`, `i18n/`

## Code Rules

### Do not add comments

Keep code self-explanatory. Use descriptive names instead of comments.

### Do not use emojis in code strings

No emojis in console logs, placeholders, or code strings. Exception: user-facing toast notifications may include emojis.

### All user-visible strings must use i18n

Never hardcode user-facing text. Use `const t = useT(); t('widgets.greeting.morning')` or `getMessage('key')`. Console logs don't need i18n.

### Translation workflow
Edit `src/i18n/locales/en_GB.json` first (it's the base file), then run `bun run translations` to sync all other locales.

### Naming conventions
Concise names without redundant prefixes. `const [open, setOpen] = useState(false)` not `const [isOpen, setIsOpen]`. Exception: `is` prefix is fine for boolean-returning functions (`isValid()`), `has` prefix for boolean properties.

### Branch strategy
Three branches: `dev` (all PRs target here) → `beta` → `main`. Hotfix branches (`hotfix/*`) branch from `main`.

### Conventional commits
Enforced by commitlint: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `style:`, `perf:`. Scopes encouraged: `feat(weather): add hourly forecast`.
