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
bun run lint             # bun lint, where a warning also fails
bun run lint:fix         # Auto-fix lint issues
bun run format           # Format with bun fmt (format:check in CI)
bun run translations     # Prune and sort locale files, update completion percentages, list unused keys
bun run performance-graph # Draw build/performance-graph.png from scripts/performance-graph/data.json
```

Build outputs: `build/chrome-mv3/`, `build/firefox-mv3/`, `build/safari-mv3/` (copied into `safari/Mue Extension/Resources/`, which is not tracked, by a hook in `wxt.config.ts`), the zips `build/chrome-<version>.zip` and `build/firefox-<version>.zip`, and `dist/` for the web build. `wxt.config.ts` generates each browser's manifest, taking the version from `package.json`. `vite.config.ts` is only the web build. Extension icons are generated from `src/assets/icon.png`; files in `public/` are copied as they are into every build.

E2E tests use Playwright against a preview of the web build (port 4173, started for you unless one is already running; set `E2E_PORT` to change it):

```bash
bun run test:e2e          # Run headlessly
bun run test:e2e:ui       # Open the Playwright UI
bun run test              # Unit tests (Vitest)
bun run test:coverage     # Same, with a report in coverage/
bun run test:live         # Ask Mue's real services whether they still answer as expected
```

Browser tests live in `tests/e2e/`, in a folder for each subject, and run in Chromium, Firefox and WebKit (`bunx playwright install firefox webkit` once; `--project=chromium` for one browser). `extension.spec.ts`, `packages.spec.ts`, `accessibility.spec.ts` and `screenshots.spec.ts` are Chromium only. `firefox-extension.spec.ts` is its own project (`--project=firefox-extension`). Those that need the built extension read `build/`, so run `bun run build` first or they are skipped.

- Logic is tested with Vitest next to the code, and what people do on the page with Playwright. Don't test the same thing in both, and don't test the inside of a component. Coverage only counts Vitest, so components look untested there
- `accessibility.spec.ts` checks every settings page, the page, the editor, menus and dialogs with axe, in both themes. Add a new settings page to `PAGES` and a new widget to `WIDGETS`; a test fails when a widget is missing. Contrast isn't checked over a photo
- `packages.spec.ts` pins the permissions of each browser and the size of the start script. A new permission turns Mue off in Chrome until people agree, so change that list only on purpose
- `firefox-extension.spec.ts` drives a real Firefox through Selenium, which fetches it the first time. Firefox doesn't let tests open an extension page by address, so they use the tab Mue opens after installing
- `screenshots.spec.ts` compares a few pages with the pictures in `tests/e2e/checks/screenshots/`, on Linux only. They are committed, because they are what it compares with. After changing the look on purpose, run `bunx playwright test screenshots --project=chromium --update-snapshots` and look at the new pictures before committing
- `tests/live/` runs once a day (`.github/workflows/live.yml`), never with the other tests, because it needs the real services. Browser tests must not: give them answers with `page.route`
- `src/i18n/locales.test.ts` fails when a translation has a placeholder English doesn't
- Don't put tests in `src/entrypoints/`: WXT builds every file there
- Before a big release, do the screen reader check in `DEVELOPER.md`

## Architecture

### Project Layout

```
src/
├── app/           # App shell: app.tsx, router.ts, modals.tsx and critical error screen
├── entrypoints/   # WXT entrypoints (newtab page, background worker)
├── features/      # One folder per feature (see below)
├── components/
│   ├── ui/        # Generic UI: button, tooltip, hint, modal, smart icon, empty state, sortable
│   ├── modals/    # Shared modals: add, reset, share
│   ├── settings/  # Settings page layout (group, row, header, preview, sortable rows, widget appearance) and controls/
│   └── classes.ts # Tailwind class strings reused across components
├── lib/           # Infrastructure: settings store, UI store, i18n, migrations, frequency manager
├── hooks/         # Shared React hooks
├── utils/         # Small helpers without a feature: format, files, links, page (the DOM) and values. One used by a single feature lives in that feature
├── config/        # Addresses (`LINKS` for the ones people open) and default packs
├── i18n/          # Locale files (locales/) and languages.json, with the name of each language
├── assets/        # Images and icons
└── styles/        # tailwind.css, base.css, fonts.css
```

Files and folders are kebab-case (`settings-item.tsx`, `use-frequency-interval.ts`). Import by path with the `@/` alias (`@/features/quote/quote`, `@/lib/settings`); there are no barrel `index.ts` files apart from modules with their own code (`lib/settings`). Tests sit next to the code they cover as `*.test.ts`. When a folder gets past about ten files, group them by subject.

### Bootstrap Flow

1. `src/entrypoints/newtab/main.tsx` - Loads settings, initializes i18n (`initI18n()`), runs data migrations, renders `<App />`
2. `src/app/router.ts` - `useDeepLink()` turns the URL hash into the open tab, section and item (hash routing is required for extension compatibility). Navigate with `navigate('/settings/quote')` from `wouter/use-hash-location`.
3. `src/app/app.tsx` - Checks first-run state, calls `loadSettings()` (which applies theme, fonts and custom CSS to the DOM) and reapplies it when those settings change. Renders `<Background>` + `<Widgets>` + `<Modals>`

### Settings (`src/lib/settings/`)

Each feature declares its settings and defaults in `features/<feature>/settings.ts` (`app` and `experimental` live in `features/settings/app-settings.ts`). `schema.ts` combines them into one object, one section per feature, and derives typed dot paths from it.

- `useSetting('quote.font.weight')` in components, `getSetting` / `setSetting` / `updateSetting` / `resetSetting(path)` / `resetSection(section)` elsewhere. Paths and values are type checked
- Controls take a path: `<Dropdown name="time.type" />`. Without `name` they hold local state from `value`
- Components re-render when a setting they read changes, so there is nothing to broadcast after a write. Every setting must apply without a page refresh
- `src/app/app.tsx` reapplies theme, fonts and custom CSS (`features/settings/api/look/apply-look.ts`) when those settings change
- `useSetting` and the controls follow the nearest `<WidgetScope value={id}>`: inside a copy of a widget, paths of its own section (`time.*`) read and write the copy's settings. In components inside a widget, write with `useSettingActions()`; elsewhere pass the widget id as the last argument of `getSetting` / `setSetting`
- Sync (`sync/`, begun by `start-sync.ts`) copies settings to `browser.storage.sync`, except `app.sync`. See Sync below
- `upgrades/former.ts` converts settings that were renamed or merged, wherever they come from: storage, copies, backups, exports, sync, 7.x and shared links. Give a setting whose shape changes a new name and add it there. Under the same name, a device with an older version would keep syncing the old shape back

### Storage (`src/lib/storage/`)

Every persisted store is made with `createPersistedStore(name, defaults, { split })` from `persisted.ts`, saved to `browser.storage.local` in the extension and `localStorage` on the web. Stored values are checked against the defaults, and changes from other tabs arrive automatically. Never touch `localStorage` or `browser.storage` directly, apart from the first paint (see below).

- `settings:<section>`: the settings
- `library:*` (`features/marketplace/library.ts`): installed packs, which are enabled, pack settings and the preset backup
- `stats:*` (`features/stats/api/store.ts`)
- `state:app` (`lib/app-state.ts`): welcome, default packs, sidebar and library view
- `state:background:*` and `state:quote:*`: the current item, when it was shown, recently shown items, the favourite and the API pack cache

`initSettings()` (`lib/settings/init.ts`) loads everything before the first render. A 7.x install (flat keys in `localStorage`) is converted once by `lib/settings/upgrades/legacy/` (`keys.ts` is the table of old keys), which also reads 7.x export files and preset packs. Only 7.x to 8.0 is supported. In the extension the old `localStorage` stays for 30 days (`state:upgradedAt`) in case something went wrong, and tabs opened together take turns, so the upgrade runs once. 7.1.1, 7.6.0 and 7.6.1 all store different keys: check each of them when changing it.

### Imports from other extensions (`src/features/settings/api/files/extensions/`)

Import also takes export files from Tabliss and TablissNG, and Bonjourr (14 and later). `import-extension.ts` recognises the file, one parser per extension turns it into an `Imported`, and `apply.ts` puts it on the page. It never changes what someone wrote: a widget they have used gets a copy beside it, the widgets that were there are turned off or hidden, and the message offers Undo. Their code is GPL, so write parsers from the format and never copy it.

### Sync (`src/lib/settings/sync/`)

`state:sync` keeps what this device and `browser.storage.sync` last agreed on. A local value that differs from it hasn't been sent, so a synced value never replaces it.

- Lists, custom CSS and notes are documents (`documents.ts`); everything else is one `sync:<section>.<field>` item, where the last change wins. A new setting whose default is a list becomes a document by itself; give it a shape in `merge.ts` when its entries have an id
- A document is split into parts under 8 KB with a checksum in its head item (`remote.ts`), so half-arrived values are ignored. The head counts each device's writes, which shows when the browser replaced a change nobody else had seen
- `merge.ts` merges entry by entry. When two devices change the same text, both versions are kept, except CSS, which merges rule by rule (`css.ts`). Which note is open isn't synced
- Untouched defaults aren't uploaded and never replace a chosen value on a device that already syncs. The last three versions of a document are kept on the device, to tell what was deleted when the browser replaces a write
- Turning sync on asks which settings to use when what is synced differs (`join.ts`, `settings/sections/sync-choice.tsx`). `syncState.join` is `new` until there is something to compare with, then `asking`, when no tab sends or takes anything, then the answer, which the next `pull` applies. Closing the question turns sync off, which changes nothing on either side. Only turning sync on in this browser starts this, so a device that already had it on is never asked. Data can arrive after sync is turned on, so a device that found nothing keeps looking for 10 minutes
- Both answers keep every list entry and whatever is written on either side. `remote` (synced settings) makes this device match, so a setting nothing was synced for goes back to its default. `local` sends this device's. A setting people type into goes in `isWritten` (`merge.ts`), unless it is a list, custom CSS or a name
- `pull.ts` takes in what arrived, and `push.ts` sends what changed. Each round reads storage again under a lock (`catchUp`), so several open tabs act as one
- What didn't fit or couldn't be sent is in `syncState.unsent`, and the Sync setting names it
- Lists synced by the 8.0 betas (`sync:notes.others`) are still read, then removed

### Setups (`src/features/setups/`)

A setup is a look and layout without anything personal. Marketplace items of type `settings`, share links and shared widgets all use the format in [`@mue/widget-kit`](https://github.com/mue/widget-kit) (read its `llms.txt`). Change the format, links or recipes there, not here.

- `api/` is sorted by what it does: `format/` (what a setup can hold), `read/` (links and 7.x presets), `apply/`, `go-back/`, `share/` and `describe/` (what the dialogs say)
- Everything from a link or the marketplace goes through `api/read/clean.ts` before it is previewed or used. A widget's `complete` drops list entries that miss something it needs and any address that isn't a public site (`publicSiteOf`), and `ranges` limits its numbers. Give every new list, number or address one of these. What people type themselves is never checked this way
- `WidgetBoundary` keeps a widget that throws from taking the page down, and the crash page offers to leave the setup
- `api/apply/apply.ts` applies one. It never writes to anything a person wrote: a widget that brings its own content is always a new copy, and widgets without a place are hidden, never deleted. The settings button always stays
- `api/apply/start-setup.ts` keeps a snapshot of the look and layout in `library.presetBackup`. `goBack` (`api/go-back/`) restores that, removes the packs the setup brought, and keeps everything written or added since. `api/read/preset.ts` reduces flat 7.x presets to a setup, and also understands backups made before setups
- Dialogs open with `setSetupDialog` from `lib/ui.ts` and load on demand: `use`, `add` (shared widgets), `share` and `link`. `#/setup/<code>` (or `#/share/<code>`, which the website uses) opens a link. Nothing is applied without the preview
- In Chrome and Edge muetab.com can ask the background worker to open that preview (`externally_connectable`, `api/open-from-site.ts`). It can do nothing else

### Custom widgets (`src/features/custom/`)

A custom widget is a recipe: JSON without code, from the marketplace (`type: 'widget'`) or a sideloaded file. It is stored as an installed pack, and the widget on the page has `type: 'custom'` with `{ recipe: <pack id>, options }`. Ready-made widgets are packs with `items` instead, which add ordinary widgets.

- `api/recipe.ts` checks a recipe before every use. `components/recipe-widget.tsx` draws it with `WidgetView` from the kit, on a `WidgetCard` or as plain text. Changes to how blocks look or what a recipe can do belong in the kit, so the website matches
- `api/load-answer.ts` keeps answers per address in IndexedDB (`api/answers.ts`), because they can be large. It asks again only when the recipe says so, waits after an error, and never in offline mode
- Nothing is fetched before people agree: the dialog names every site and draws the widget from its saved sample, and an update that adds one asks again (`api/receive.ts`)
- A recipe can remember things (`saved`). They are in `custom.saved`, which is `private`: never in a setup, a shared widget or an address. `WidgetView` calls `onSave`, and a preview leaves it out, so its controls do nothing
- Mue ships no recipes of its own. Ours (Daily focus, Habit tracker, Water counter, Daily checklist...) are in the marketplace. Write a new widget as a recipe there when its blocks are enough. Widgets that already exist stay as they are: their settings, sync, shared links and translations depend on it
- Options pages are generated from the recipe's option types in `components/option-row.tsx`. A new option type in the kit needs a control there
- `useWidgetChoices()` lists what can be added, including installed custom widgets. `packs.ts` adds, counts and removes the widgets that use a pack

### Installing packs

Installing or removing a pack never changes what is on the page. `install()` marks a photo or quote pack as `waitingPack` in `state:background` or `state:quote`, and the next tab or refresh shows it once, whatever the update frequency. It returns a function that shows it straight away, for the message's Show now button, or nothing when it would have no effect (a favourite is pinned, offline mode, the widget is off, or the pack needs an API key). Default packs pass `now: true`. A pack that asks a site has nothing to show until it has answered, so `show` waits for that. Until then an offline photo stands in (`photoInfo.offline`), which is replaced as soon as there is a real one, however often photos change. Someone coming from 7.x starts like this, because their photos now come from a pack.

Removing packs (`removePacks`) returns a function that puts them back with their order, on or off state and settings; use `uninstallWithUndo` for one pack. Look packs up with `findPack(key)`, which knows ids, names and former names (`api/updates/renamed-packs.ts`).

Pack settings are a page (`components/settings/pack-settings.tsx`), under wherever it was opened from: `#/library/added/<id>`, `#/settings/background/source/<id>` and `#/discover/item/<id>/settings`. In Discover it covers the frame, which stays loaded underneath.

Installed items update by themselves: when settings open, at most once a day, `api/updates/update-packs.ts` compares `versions.json` from the marketplace (when each item last changed) with `updated_at`, and only fetches what differs. A widget or photo pack whose new version contacts another site is never updated quietly: it waits in `state:app` (`updatesWaiting`), with a dot beside Library and a row there. Setups are left alone, because updating one would change the page.

### Photo APIs people add

A sideloaded photo pack can have `api_provider: 'custom'`. There is no dialog for adding one any more (the marketplace covers it), but the ones people have keep working. `api/packs/custom-photo-api.ts` finds the photos in whatever the address answers with: an image, or JSON in most shapes. Addresses people enter can hold a key, so photos whose address may hold it are `private`: no copy, share or image proxy, and hidden by a hash.

### Photo packs that ask another site

A photo pack in the marketplace can ask any site that allows it, without code here or in the Mue API. `photo_map` in its JSON says where things are in the answer, and `api/packs/photo-map.ts` reads it:

- `list` is the path to the photos (or the tag, in a feed) and `take` limits them. `url`, `photographer`, `photographer_page`, `description`, `photo_page` and `colour` are texts with `{paths}` in them
- `{date}` in `api_endpoint` is today. The pack's settings are added to the address, unless `params` says what to send, such as `{ "key": "{api_key}" }`. `headers` works the same way, and `{page}` is a random page up to `pages`
- An option of a setting can send something else than it stores, with `sends`

Pexels, Pixabay and Flickr work this way too, so add a new source to the marketplace, never here. People coming from 7.x have those packs without `photo_map`, so `pack-cache.ts` fetches their new version just before it is needed. `attribution` in the pack says who to credit.

### Photo quality

`background.quality` (`Photo quality` under Background) is sent to Mue's API and Unsplash, whose own quality fields are hidden. `auto` goes by the size of the screen and the browser's data saver (`api/packs/photo-quality.ts`). Other sources choose their own sizes.

### Mue Photos

Its settings page shows the categories as pictures (`components/settings/mue-categories.tsx`). All are on by default, stored as nothing so new categories are included, and the last one can't be turned off. The pack's own `categories` field is hidden.

### Unsplash

People choose topics and collections from one search box on the settings page of the Unsplash pack (`components/settings/unsplash-sources.tsx`), which replaces the pack's own `collections` field. It opens with the topics, and typing finds collections. What is chosen shows below as picture tiles, like Mue Photos. Choosing nothing is Mue's mix. Illustration topics and ones that have ended are left out. Its `topics` are kept beside it in the pack's settings. Everything goes through the Mue API, which holds the key: one limit is shared by everyone, so ask for several photos at once (`AT_ONCE` in `api/packs/ask-pack.ts`) and never while someone types. Addresses on images.unsplash.com have a different token each time: compare them with `withoutToken`.

### Pictures through DuckDuckGo

Imgur answers some countries with a picture saying it isn't available, which looks like any other picture. So `getProxiedImageUrl` (`marketplace/api/images/image-proxy.ts`) always loads pictures on Imgur through DuckDuckGo, and those on other sites only when `app.imageProxy` is on. Use it wherever a pack's picture is shown, but not for `private` photos. Store, compare, copy and share the original address. The proxy doesn't let a page read its answer, so downloading such a photo opens it in a tab instead.

### Textures, time of day and videos

`TextureLayer` draws `background.texture` above the effects, so blur leaves it alone. `background.moving` makes gradients drift, at `background.movingSpeed`, unless animations are off or motion is reduced. Photo packs can hold videos, which skip the image proxy. Videos start paused when animations are off or motion is reduced (`hooks/use-video-paused.ts`), and the page menu pauses and plays them. Own videos have sound, a volume and a speed (`hooks/use-video-playback.ts`): when the browser refuses sound, the video plays muted and gets its sound at the first click or key.

`background.match` picks photos for the part of the day (`api/match/day-part.ts`) or for light and dark (`shadeOf(app)`): from a folder for own photos (`dayFolders`, `themeFolders`), from an installed pack for photo packs (`dayPacks`, `themePacks`). `api/match/photo-match.ts` holds all of it. A slot that is empty or has nothing to show means every photo. The background remembers what it was chosen for (`chosenFor` in `state:background:current`), and counts as due when that no longer matches; an open tab follows a theme change straight away. A favourite, a waiting pack and a photo chosen by hand still win.

`background.fit` shows whole photos over `backdropOf` (`media/look/placeholder.ts`): the blur hash, else the colour, else black. Never blur the photo itself for it.

### Own photos

`api/own-photos/custom-background-db.ts` keeps them in IndexedDB as files (`Blob`), so reading the whole list to choose one doesn't load any picture. Photos an earlier version stored as text (`url` with a data URL) become files the first time they are read, one at a time. Show one with an object URL, which `background.tsx` revokes. `media/files/shrink-image.ts` makes photos over 2 MB fit a 4K screen, and leaves smaller files and animations untouched. `ImageDecoder` says what is animated, and a file that could be is left alone where the browser doesn't have it. A backup holds them only when asked (`settings/api/files/export.ts`), up to a size that can be read again, and importing skips the ones already there.

### Switching source

Changing where photos or quotes come from shows the new source at once, and coming back shows what that source had before in this tab, not a new one. Nothing is kept between tabs: `use-background-loader.ts` holds the photos and `changeQuoteSource` the quotes.

### Going back to a photo

`state:background:history` holds the last ten backgrounds, the newest last. `api/shown/photo-steps.ts` goes back and forward through it: `showPrevious` and `showNext` put one in `returning`, which the loader shows instead of choosing. After the newest one, next means a new photo. Where someone is in the list isn't stored, because it is whatever this tab shows. Photos that are hidden, whose pack is off or that belong to another source are skipped, and one that no longer loads is forgotten.

The Photo arrows widget (`features/photo-arrows/`), the menu of the photo information and the keys all use these two. The widget isn't a `button`, because it is two buttons wide and those are placed as squares.

### Photo map

The map on a photo's card is drawn on a 2D canvas from [OpenFreeMap](https://openfreemap.org) vector tiles, with no map library. `api/map/` picks the tiles at zoom 9 (`view.ts`), reads them into shapes (`scene.ts`) and draws them in the theme's colours (`colours.ts`, `draw-map.ts`). Tiles stay in the query cache, so a theme change only draws again. The credits under the map are required.

### Photo titles

A photo is titled with its place, or its description when it has none. Show a description only through `tidyDescription` (`api/credit/tidy-description.ts`), which takes out links, hashtags and requests to follow or donate. Fixed rules do this, so no text leaves the device.

### Hidden photos

"Don't show again" adds a photo's pun or address to `background.exclude`, which syncs, and what is needed to show it in the list (`#/settings/background/hidden`) to `state:background:hidden`, which doesn't. `api/shown/hidden-photos.ts` holds all of it. Hiding a favourite stops it being the favourite. Quotes work the same way: `quote.exclude`, `features/quote/api/hidden-quotes.ts` and a list under the quote settings. The rows that open the lists only show when something is hidden.

### Data fetching

Use TanStack Query (`useQuery`, the client and `fetchJSON` are in `src/lib/query.ts`) for server data such as weather, geocoding and marketplace lists. Don't cache responses in storage by hand.

### Speed

Every new tab loads and runs the start file (`newtab-*.js`), so keep out of it what the first paint doesn't need. Installing packs (`marketplace/api/install/`), setups and recipes load on demand: nothing the page itself imports may import them. A clock (`useAlignedNow`) stops in a hidden tab, unless it has to ring (`whileHidden`).

### First paint

A new tab starts with the blur (or colour) of its photo, before Mue itself has loaded, and the photo sharpens over it. Nothing should flash white or black, or change once it is on the page.

- `public/first-paint.js` is a plain script in the head, because extensions can't have inline scripts. It reads `paint:next`, draws it behind the page and starts loading the photo. This is the only thing kept in `localStorage` directly, because the browser's storage answers too late
- `features/background/api/first-paint/next-tab.ts` writes that hint whenever the background, its settings or the library change. It also downloads the next photo when photos change at least every hour, unless the device saves data
- `prepareBackground` chooses the next background ahead and keeps it in `state:background:prepared`. The next tab uses it if it is still among the choices, and picks another when it isn't. A new kind of background has to work with `ahead`, which asks for nothing and remembers nothing
- `leaveFirstPaint` takes the drawing away when the page takes over. `useLayers` starts with the same picture, so nobody sees the change. `prepareImage` uses the photo the script already loaded
- The hint also has the fonts the page uses, so text doesn't change font once it is there. `loadFont` finds the links the script made
- `preloadWidgets` (`widgets/registry/preload.ts`) loads the code of the widgets on the page before the first render, for at most 0.3 seconds, so none turns up later and moves the others. A widget that loads on demand uses `lazyPage` in `registry/views.tsx`
- The photo information comes with the blur (`arriving` in `shownBackground`), and doesn't wait for the photo
- Widgets fade in over 0.3 seconds (`page-fade`), like the pictures in them, the first photo over 0.4 and later ones over 0.6
- Weather and forecasts from the last hour (`state:weather`) and authors Mue has looked up before are shown straight away. `features/quote/api/next-quote.ts` chooses the next quote of every quote widget ahead (`prepared` in its slot), looks up its author and loads the picture, unless the author's picture is off or the device saves data. A new quote is chosen before the page is drawn, so the last one never shows first

### Year in review

A review of someone's year is planned for December 2027, made on the device from the event log (`features/stats/api/history.ts`), which is the only thing with dates and keeps 14 months, so a whole year is still there when its review is read. The all-time totals are in `statsStore`. The log can hold hundreds of thousands of events: count them with `countEvents`, and load them only to export or review them. Each `detail` is stored once, however many events are about it, and backups keep it that way (`eventDetails`). What isn't recorded during the year can't be recovered, so keep these events and their `detail`: `tab-load`, `photo.shown`, `quote.shown`, `pomodoro.finished`, `todo.done`, and the favourites and downloads with their photo or quote. Nothing leaves the device and `stats.recording` turns it off. Never record what someone wrote or searched for, or anything about their own or private photos (`photoDetail`, and custom quotes are left out). Backups hold the log, and importing one adds to it. `pomodoro.finished` can be logged by several tabs, so count each `endedAt` once.

### Tab icon

`app.tabIconStyle` is one of the ready-made icons (`TAB_ICONS` in `settings/api/tab-icon/tab-icon.ts`) or `custom`, which uses `app.tabIcon`. Choosing a ready-made one keeps `app.tabIcon`. The PNGs in `src/assets/tab-icons/` are drawn at 128px from the files in `assets/tab-icons/`. `original.png` and `classic.png` there are Mue's real former logos, so don't redraw them; a new one also needs a name in `tab_icon.options`.

`app.tabIcon` is an emoji or short text, or an image as a data URL small enough to sync (`shrink-icon.ts`). `tab-icon.ts` checks it each time it is applied and ignores anything else. Emoji and text are drawn as an SVG, which stays sharp and follows light and dark.

### UI requests (`src/lib/ui.ts`)

A second Zustand store, not persisted, for one-off requests between components: `requestNewBackground()` and `requestNewQuote()`. Listeners subscribe with `uiStore.subscribe`.

Show messages with `toast` from `@/lib/toast`, never from `sonner`, which only loads with the first message.

### Keybinds (`src/features/keybinds/`)

One listener (`listen.ts`) runs the actions in `actions.ts`. They work through the stores rather than in components, so none depends on a button being on the page; widget actions use the widget under the pointer, or the first one. Keys are ignored while typing, in menus, in dialogs (`Modal` counts open ones in `uiStore.dialogs`) and in the layout editor. A new action needs a default key and group in `settings.ts`, an entry in `actions.ts` and a name in `settings.keybinds.actions`. Show its key with `<KeyHint action>` wherever a menu offers the same thing.

### Features (`src/features/`)

Widgets: background, countdown, greeting, maximise, message, news, notes, photo-arrows, pomodoro, quicklinks, quote, refresh, search, settings-button, time, todo, weather. App features: keybinds, main-modal (the modal shell and sidebar), settings (the settings view, its sections and import/export), marketplace (discover, library, pack install), stats, welcome, widgets (widget layout, copies, embeds and the layout editor).

```
feature/
├── feature.tsx   # Main component (widgets)
├── options/      # Settings panel UI
├── components/   # Subcomponents
├── hooks/        # Feature-specific hooks
└── api/          # Data fetching and logic
```

### Widgets (`src/features/widgets/`)

`widgets.items` lists every widget: `position` is `null` when stacked in a `column` (`left`, `center`, `right` or the id of a `group` widget, centre when missing; array order) or `{ anchor, x, y }` with offsets measured inwards from one of nine anchors. The first widget of a type has the type as its id, `settings: null`, and uses the normal section with its `enabled` flag. Copies and embeds carry their own `settings`.

- `api/layouts.ts` holds the ready-made layouts and Reset layout. Both keep copies, embeds and groups, and return a function that undoes them
- `api/items/` reads, adds, duplicates, removes and moves widgets, a file for each; `api/geometry/` holds the pure maths of anchors, snapping, overlap, the panel and buttons
- `editor/` is the on-page layout editor at `#/edit/<id>`, loaded on demand. `editor.tsx` puts it together from `moving/`, `panel/` and `undo/`. It draws boxes over the live widgets rather than wrapping them
- The editor shows a small bar with undo and redo in the bottom corner. Clicking a widget selects it and shows `panel.tsx` beside it instead, with undo and redo in its header. The panel opens on a widget's few most used settings (`quick` in `registry/views.tsx`, which every widget must bring), its size, and rows that open Appearance, Position or another page. Everything else is on the full settings page, which More settings at the bottom opens. `placePanel` in `api/geometry/panel.ts` puts it beside, below or above the widget so it never covers it. Dragging doesn't select, and shows the bar rather than the panel. Resizing a quote of several lines by its corner fixes its width, so it scales instead of wrapping differently. Clicking away or Escape closes the editor. Double-clicking a widget or the empty page opens it (`edit-on-double-click.ts`). Right-clicking opens only the menu, which is also how widgets are added in the editor. `undo.ts` records changes to the widget settings, one step per gesture. It is shared with the right-click menu (`components/menus/widget-menu.tsx`, and `page-menu.tsx` for the empty page, which adds widgets and is the way into settings) where Undo only shows until the next click elsewhere (`recent`), and forgets its steps when widgets change outside the editor. The panel never gets shorter while a widget is selected, so its pages don't jump
- Adding a widget from the right-click menu is a grid (`components/menus/add-menu.tsx`), so all of them fit without scrolling. `api/grid-step.ts` makes the arrow keys follow it
- Everything that can be dragged also has a button in `layout-section.tsx`, the panel's Position page; `pinTo` in `api/geometry/anchors.ts` keeps pinned widgets clear of each other
- `widgets.controls` holds the position of the photo information, which renders in a `ControlFrame` and can be moved in the editor like a widget. Its look is the `photoInfo` section, on its own page (`background/options/photo-settings.tsx`), and is part of a setup, apart from its CSS
- There is no navbar. Settings (`settingsButton`), Refresh and Maximise are button widgets (`isButton` in `registry/registry.ts`, `components/popup/button-widget.tsx`), side by side at the top right by default. Layout ideas keep them there. On small screens `clearOfEdges` and `besideButtons` in `api/geometry/buttons.ts` keep other widgets clear of pinned buttons
- Maximise hides `#widgets` with `visibility`, so the button that was used stays visible wherever it is, including in a group, and any others hide. `useMaximised` ends it on Escape, when the last maximise button is removed, when the editor opens and when the background is off. `page-leave` fades each `page-fade` box out first, apart from the button and the group it is in (`data-stays`)
- `lib/settings/upgrades/navbar.ts` converts the old navbar (7.x and earlier 8.0 versions), including its notes, todos and apps. It also adds the settings button once for people who had Mue before it existed; `uiStore.placing` then moves it off anything it covers
- `editor/moving/use-kept-apart.ts` keeps widgets from covering each other when the window gets smaller, with `--clear-x` and `--clear-y` on the page only: saved positions never change. In a small window (`SMALL`) that still has no room, `#widgets` is scaled down, and when that isn't enough, or on a phone, widgets go in one scrolling column, centred while there is room, with the buttons and search staying where they are (`components/frame/stack.ts`). It checks again when a widget changes size. Widgets with the same anchor stay as someone put them, and it is off with `widgets.push`, in the editor and while maximised
- Every widget appears with `page-fade` on its outermost element, in every style it has. Never fade something around a `glass` box: browsers don't blur behind it until that fade ends, so the blur snaps in. Put `page-fade` on the box itself
- Pictures in widgets use `SmoothImage` (`components/ui/smooth-image.tsx`), which fades them in once loaded
- Pictures of looks and layouts are built one at a time with `InTurn` (`gallery/entries/in-turn.tsx`), so settings open at once, and clocks in a picture don't tick
- `editor/moving/push.ts` moves other free widgets out of the way (`widgets.push`), live while dragging. Stacked widgets stay put, and one that grows pushes the free ones. Call `settle(id)` after anything that moves or resizes a widget in the editor
- A quote and its author are two widgets. `quoteInfo` (`features/quote/quote-info.tsx`) shows the author of one quote, linked by id in `quoteInfo.quote`, and never loads a quote itself: it reads the quote's own slot. `features/quote/api/links.ts` answers which quote an author follows. Adding or copying a quote brings its author, and deleting it takes it along
- People's own quotes are a table (`options/custom-quotes.tsx`), and Messages uses the same rows: `useRows` keeps an empty one at the end and offers Undo, and `TextCell` grows with its text. Pasting several lines goes through `api/split-quotes.ts`. The author column shows who Mue takes an author for. `person` in a quote is the Wikidata id someone chose, or `none` for just a name, which is never looked up. Lookups in the table go one at a time (`lookUpInTurn`), because Wikidata blocks people who ask too fast. Only a person, or something that can speak such as a character or a band, counts as an author
- A pinned quote and its author start as a pair (`api/pairs.ts`): a group without a background or description, holding only those two. That keeps the author under text of any length. The editor doesn't show the group; `leavePair(id)` ends it when either is moved, leaving the other where it was. Call it before anything new that moves a widget
- `lib/settings/upgrades/quote-info.ts` separates the two for settings, exports and backups from before (8.0 betas and 7.x), once, when `settings:quoteInfo` is missing. `features/setups/api/format/quote-info.ts` does the same for setups and links. There a quote without an author says `authorDetails: false`, and `quoteInfo.quote` is a number that counts the quotes
- A group sizes itself to its widgets and `group/use-fit.ts` scales it down with CSS `zoom` when it is too big for the screen or column. Divide on-screen distances by `zoomOf(element)` before writing them to a widget's styles
- Every widget is described once, in `features/<name>/widget.ts` with `defineWidget`: icon, title, category, first place, kind (`card` or `button`), resizing, defaults, and for every setting whether it can be shared. List it in `registry/registry.ts`, and its component, menu, options page and `quick` settings in `registry/views.tsx`. They are two files because the settings store reads the first, which must not import components. Types, menus, undo, router sections and the settings schema follow. `widget.ts` files must not import components either
- A setting that holds the id of another widget goes in `links`, so going back from a setup restores it. A setting's `sharing` is `look` (always shared), `content` (only when ticked) or `private` (never leaves the device). A test fails when one is missing. Changing a default changes how links people already shared look, so a snapshot pins them
- `gallery/` is the Widgets tab: On your page (`page/page-preview.tsx`, a copy of the real widgets behind the modal made by `page-copy.ts`, which is only a picture, the widgets shown, layouts and Reset layout) and Add a widget. Each picture is the real component with `preview`, given its defaults and the definition's `sample` through `SampleSettings`, so it never reads or changes what the person wrote. A widget that loads data must show something of its own when `preview` is set, without a request. `entries/library-entries.tsx` adds ready-made widgets from the Library
- Marketplace items are shown where people choose that kind of thing, and Discover is for browsing. `useNewestWidgets` reads a complete list of the newest widgets, which the marketplace's build writes (`shelf/widgets.json`), only when that page opens. `gallery/entries/newest-entries.tsx` draws widgets from the saved answers that come with them (`SampleWidget`): a picture never asks a widget's own sites. Adding one that contacts nobody takes one click, and any other opens the dialog that names its sites. Setups are only linked to (Browse setups), and `SuggestedPacks` does the same for photo and quote packs, with `PackDialog` to look inside one
- A copy with `hidden` is kept but not shown. Setups use it, and adding a widget of that type brings it back
- Lists of installed packs use `InstalledPackList`. In the editor panel they are rows with a Discover more row, without cards or suggestions. The photo information's panel opens the photo packs this way
- Option pages render both in settings (`#/settings/widgets/<id>/<page>`) and in the editor panel, where `in-data-compact:` classes apply
- Browsers hide whether an embed was refused, so `embed/embed-check.ts` asks muetab.com/embed-check when an address is saved and keeps the answer in `embed.refusedUrl`. Local addresses are never sent
- `editor/moving/move-handle.tsx` is the pill that appears when the pointer is near a widget's top edge outside the editor. It and the editor share the dragging in `editor/moving/use-move.ts`, whose `onDrop` tells the pill where the widget landed. On button widgets it appears a little later and clear of the button (`pillLift`), and the quick links popup leaves a gap for it (`use-pill-room.ts`). There it also names the button, so the pointer never gets a tooltip as well; the tooltip is for the keyboard and while maximised
- Quick links can be shown on the page or behind a button (`quicklinks.show`). `features/quicklinks/components/links-popup.tsx` opens the same links, with the same appearance settings, in a popup. It replaced the navbar's Apps: `lib/settings/upgrades/navbar.ts` turns Apps that were on into a copy where they were, and keeps the links of Apps that were off in `quicklinks.appLinks`, which quick links settings offer to add
- Groups of links are made and changed through `features/quicklinks/api/links/groups.ts`; the first one turns `quicklinks.grouped` on. Read them with `byGroup`, which leaves out empty groups and shows links whose group is gone on their own
- `quicklinks.source` shows a bookmarks folder or the most visited sites instead of saved links (`api/browser/browser-links.ts`), with an optional permission asked for when it is chosen. Read links through `useLinks()`, not the setting. Nothing from the browser is stored or shared, and most visited sites have letters for icons, because looking up an icon tells another site. The folder is kept by name, since ids differ between devices
- Bookmark sync (`features/quicklinks/api/browser/bookmark-sync.ts`) follows the bookmarks bar in every open tab. `state:bookmarks` keeps which bookmark became which link on this device, because bookmark ids differ between devices. `match-bookmarks.ts` never changes a link someone edited or brings back one they removed; only syncing by hand does that
- The icon of a quick link comes from the site itself, then from DuckDuckGo (`api/icons/find-icon.ts`), never from Google. Google's own apps are drawn from `simple-icons`
- The search engine can be chosen everywhere but in the Chrome build, because Chrome's store forbids it. `import.meta.env.BROWSER` leaves the list out there, and a test checks that. One choice counts for every search box, and it is never part of a setup
- Notes and todos can be behind a button too (`show`, `keepOpen`, `hover`). `components/popup/button-popup.tsx` is the button and popup all three share; what is inside can offer `<PopupPin />`. People upgrading from 7.x get their notes and todos this way, in the corner where they were, so nothing private appears on the page. New ones start on the page
- The world clock is a `time` widget with `type: 'world'`, offered as its own choice in `WIDGET_CHOICES`
- Numbers that tick (clocks, pomodoro, countdown) go in `SteadyDigits` (`components/ui/steady-digits.tsx`), so nothing moves as they change. `tabular-nums` does nothing in Mue's font or many others. The real text is there once for screen readers, and the digits people see are drawn by CSS, always left to right
- News feeds are read through muetab.com/news-feed (most can't be read by a page) and kept in `state:news` for 30 minutes, so new tabs don't fetch again
- Notes keeps the open note in `notes.id`, `text` and `pinned`, and the rest in `notes.others`. Change them through `features/notes/api/notes.ts`
- The pomodoro timer is kept in `state:pomodoro` as the time it ends, one per widget, so it carries on across tabs and reloads. `timer.ts` holds the pure steps
- Widgets must not position themselves. `in-data-sized:` applies when the user has set a width

- Firefox ignores `preventDefault()` on `pointerdown` in extension pages (not on the web), so cancel `mousedown` to keep focus where it is. A non-modal Radix menu needs that on its trigger, or it closes as it opens. Only `firefox-extension.spec.ts` can catch this

### Welcome and tour (`src/features/welcome/`)

`welcome.tsx` is two short steps for new people. `tour.tsx` then highlights parts of the page one at a time, with Skip. `tour` in `state:app` says which one is waiting: `new` after the welcome, `upgrade` after coming from 7.x, `null` once finished or skipped. It waits while settings, the editor or a dialog is open, and leaves out steps whose widget isn't on the page. Add a step in `STEPS`, with its target in `useTargets` and its text in `welcome.tour`.

### Widget appearance

Every widget with text can have its own font, colour, background and CSS (`font`, `colour`, `surface`, `css`), from `widgetAppearance` in `features/widgets/appearance.ts`. Spread it into the widget's defaults, `appearanceSharing` into `sharing` and `appearanceChoices` into `choices`, and end its options page with `<WidgetAppearance widget="…" />`.

- `app.surface` is the background of every widget; `surface.custom` gives one widget its own, starting from the page's. `WidgetSurface` offers it as Default, Glass, Solid or None. Both become the `--glass-*` variables, so draw boxes with the `glass` utilities and nothing else is needed. `boxed` in `defineWidget` says whether a widget has no box of its own and should be given one
- Mark the parts people may want to style with `data-part` and list them in `features/widgets/parts.ts`. A test compares the two, and the Custom CSS page shows the list
- `css` on a widget is `private`. `app.styles` is the CSS a setup brings: it is kept apart from `app.customCss`, cleaned with `cleanStyles` from the kit each time it is applied, and goes when the setup is left

### Fonts

`features/settings/api/look/fonts.ts` is the only place that asks for a font. `app.fontSource` is Google Fonts or Bunny Fonts, which answer the same addresses. `DEVICE_FONTS` are the browser's generic families and are never downloaded, and offline mode asks for nothing. `page-fonts.ts` puts the widget font and the settings font in `--text-font`, which `base.css` gives to every element, so nothing needs a selector of its own. A new place that draws widgets outside `#widgets` goes in its `WIDGETS`. Write a family with `fontStack`, because the generic ones can't have quotes.

The font dropdown writes each name in its own font with tiny files that come with Mue (`src/assets/font-previews/`), so opening it asks nobody. After changing `font-names.json`, run `bun run font-previews` (it needs `uv`). The files hold only the letters of the name, without the font's own name in them, because many licences reserve it for unmodified versions, but with its copyright and licence.

Mue's own font is in `styles/fonts.css`, written by hand because the CSS of `@fontsource/lexend-deca` also brings WOFF files no browser needs. `Lexend Deca Display` is the same font with only the regular weight, so text on the page keeps the bold the browser makes.

### Size

`app.widgetSize` makes every widget bigger, on top of its own size. Read a widget's size with `useZoom('time.zoom')`, not `useSetting`. Buttons with only an icon keep their size, because they are pinned side by side.

### Accent and page colours

- `app.accent` replaces Mue orange everywhere: settings, dialogs, widgets, Discover and the changelog. Empty means orange. `features/settings/api/theme/theme.ts` turns it into `--brand`, `--brand-ink`, `--primary`, `--primary-foreground` and `--ring` for both themes, moved towards black or white only as far as needed to be seen. Use those tokens, never a fixed orange, and nothing else is needed
- `app.theme` can be `custom`: `app.palette` has a background, a text and an accent, and `paletteColours` in the same file makes every token of settings, dialogs, menus and cards from them, so a new surface token needs a line there. The contrast maths is in `contrast.ts`. Widgets take the theme too, unless `app.themeWidgets` is off: `widgetColours` puts some of the accent in cards, their border and buttons, and dark themes tint the text on the photo. Choosing a theme clears `app.surface`'s colours and `app.widgetColour`, which would hide it, and Undo puts them back. A widget's own colours always win. `success`, `syntax-*` (the CSS editor) and `knob` (a switch that is on) are tokens for the same reason. Ask `shadeOf(app)` whether it is light or dark, never `app.theme`
- Themes are a page of Discover on muetab.com, from the marketplace's `data/themes.json`. Choosing one there sends `marketplace:theme:apply`, and `features/settings/api/theme/try-theme.ts` checks its colours, copies them into `app.palette` and offers Undo, so nothing is installed and a new tab never asks for it. The Themes row in Appearance opens that page and names the theme in use: `app.galleryTheme` keeps its name with its colours, and `themeNameOf` gives the name only while `app.palette` still matches them. `discover-skeleton.tsx` has the shapes shown while the frame loads: keep them like the pages on muetab.com
- `app.widgetColour` is the text colour of widgets on the page (`--page-text`). A widget's own colour wins over it, and cards keep the colour that suits their background. Don't write `text-white` in a widget
- With the background off, `body.no-background` makes the page the theme's background and `--page-text` its text, whatever the device prefers
- `.dark` also sets `color-scheme`, which native checkboxes, time fields and scrollbars follow. Don't set it on single controls
- `use-frame-look.ts` is what embedded muetab.com pages are told about the look and the settings font, in the `marketplace:config` message and never in their address
- Discover's cards have a bookmark, which saves an item for later, at the top left and + at the top right, like Mue's own. `marketplace:library` tells the frame what is installed, and a `marketplace:item:install` without a `type` comes from a card, so Mue fetches the whole item before adding it
- "Only the look" in the share dialog makes a setup without widgets, which leaves the layout alone

### Ready-made looks (`src/features/setups/ready.ts`)

Whole pages offered under Widgets, opened in the same preview as any setup. Looks, layouts, the welcome and the setup dialogs all draw a page with `PagePicture` (`features/setups/components/page-picture.tsx`): the real widgets with their samples, scaled down. The setup dialogs pass `ownScreen`, which draws it at the size of this window, because pinned widgets would cover each other on a smaller one. Sharing and adding widgets pass `closeUp`, which draws only those widgets, as large as they fit, with what is behind a button shown open. They may only use what ships with Mue and our own marketplace widgets, named by id in `MARKETPLACE_WIDGETS` and left out of the page when they can't be fetched: no other site, and no name, picture or code from another project. A test checks each one, and that nothing in it is dropped when it is read. Each has a font of its own from `settings/api/look/font-names.json`, which `inItsFont` gives to all its widgets. Their names are written in it with `gallery/looks/look-fonts.tsx`, which asks for only the letters needed, under a name of its own (`Look …`), so the same font on the page stays whole.

### Styling

Components are styled with Tailwind utilities in their markup (preflight is off, so native buttons need `border-0 bg-transparent text-inherit`). Shared theme colours come from `@mue/ui/theme.css`; `src/styles/tailwind.css` adds the extension's own and defines the shared `glass` and `glass-button` utilities. Class strings reused across components (settings titles and subtitles, empty states, small and add modals) are exported from `@/components/classes`. Plain CSS in `src/styles/` covers what markup can't: `base.css` (global elements, keyframes) and `fonts.css`. That CSS is unlayered, so it beats utilities; use `!` to override it.

Class names such as `greeting`, `clock` and `quotediv` carry no styles but stay in the markup: users target them from the Custom CSS setting.

### Small movements

Marks that show what is chosen or pointed at slide instead of jumping, with `useGlide` and `Trail` from `@mue/ui/motion` (read its page first). Menus on the page put `<MenuTrail />` first in their content. Buttons on the page use `buttonIcon` for their icon. Anything that moves has `data-glide` or a CSS transition with `motion-reduce:transition-none`, so it stops for people who want less motion and when animations are off in Mue. Nothing may run while it stands still. A change to the whole look, such as choosing a theme, goes through `crossFade` from `@mue/ui/motion`, but never one people drag, such as a colour.

### Settings pages

Pages are built from `Header`, `Group` (a titled card) and `Row` (label on the left, control on the right) in `src/components/settings/`. Sizes and colours follow muetab.com.

- `<SwitchRow name="time.seconds" title={...} />` for every on/off setting; the whole row is clickable
- `<Row title reset="time.zoom">` shows Reset only once that setting differs from its default
- Name a setting so it needs no description. Add one only when people would choose wrongly without it
- Icons don't move by themselves. The one on Check for updates turns while it checks
- Library cards are the same as Discover's (`PackCard`, and `PackGrid.tsx` on the website): change both together
- `<Row title onClick>` opens a sub-page. Prefer more rows on one page over a sub-page
- `Tiles` for choices people judge by eye (theme, filters): each option has a `preview`, usually drawn on `<Photo />`, the current background
- `PhotoStage` shows the current background with the user's effects at the top of a page. Put a live preview of what the page changes on it
- `Segmented` for two to five short options, `Dropdown` for more
- `TimePicker` and `DatePicker` instead of the browser's own time and date fields
- Controls take a `label` for screen readers and show no label of their own; in dialogs wrap them in `Field`
- Content lines up with the title: `pageScroll` on the scrolling area, and `ps-4` around Discover's frame because muetab.com adds 16px itself. Tabs for a whole page use `PageTabs`, which puts them under the title bar and outside the scrolling area, so nothing scrolls behind them. The bar then drops its own line
- Draw a line only between rows of a list, or where scrolling content passes under something fixed. Spacing separates everything else
- Tokens and shared components come from [`@mue/ui`](https://github.com/mue/ui), pinned to a tag in `package.json`. Read `node_modules/@mue/ui/llms.txt` and a component's page before using it. Change shared parts there, not here, and record design decisions in its `docs/patterns/`; `src/components/ui/` is for pieces only the extension needs
- In new markup use the website's tokens (`bg-card`, `bg-muted`, `text-muted-foreground`, `ring-border`), not `glass-*` or `modal-*`, which are for widgets on the photo

### Modal & Settings System

`src/app/modals.tsx` orchestrates the main modal, welcome and preview. Dialogs use `Modal` from `@/components/ui/modal` (Radix Dialog), which needs a `title` for screen readers. The main modal (`features/main-modal`) has one sidebar (`SIDEBAR_GROUPS` in `tab-config.ts`) for the settings sections, Library and Discover (marketplace). Smaller pages are sub-pages of a section (`subPages` in `settings.tsx`, such as `general/language`), and `MOVED_SECTIONS` in `router.ts` keeps old links working. `Header` renders into the bar at the top of the modal, where sub-pages get a back arrow (`parentPath`). Deep-linking via URL hash: `#/settings/general/language`, `#/discover/quote_packs`.

`main-modal/page-motion.ts` moves between pages: the mark moves first, the old page leaves, and only then is the new one built and brought in. `page-move.ts` says which way: down or up the sidebar, into a page or back out of it, or to another tab of the same page. The title changes at once and never moves. Going back also restores how far the page was scrolled. Discover's own pages move inside its frame. `current` in `main-modal.tsx` is what was chosen, `shown` what is drawn. The sidebar's words change colour exactly where the mark covers them, with `useCarryingGlide` from `@mue/ui/motion`.

`main-modal/use-kept-focus.ts` keeps the keyboard's place in there: a new page focuses its heading, going back focuses the row that was opened, and when the focused thing is removed the next one gets the focus. Nothing else is needed on a page. `ModalHeader` names its dialog.

### i18n (`src/lib/i18n/`)

One i18next instance. English (`en-GB.json`) is bundled and is the fallback for every missing string; other locales load on demand. Locale codes are BCP 47 (`en-GB`, `zh-Hant`); `scripts/extension-locales.ts` turns them into the browser's `_locales` folders at build time, translating the manifest description from `app.extension_description`.

- `useT()` in components, `t()` everywhere else; `useLanguage()` for the current code
- Keys are grouped by feature: `<feature>.widget.*` for the new tab, `<feature>.settings.*` for its settings section, `settings.*` for settings-only sections (appearance, advanced, about...), `app.*` for the shell, `common.*` for shared words, `toasts.*`. Achievements live under `stats.achievements.<id>`
- A setting row is `{ title, description }`; dropdown choices go under `options`
- Keys are typed from `en-GB.json` (`i18next.d.ts`), so an unknown key fails the typecheck. Write keys literally, or build them from typed unions; `TranslationKey` types a key held in data
- Discover's texts are translated here too: `marketplace.discover.*` is used only by muetab.com, which has the English in `app/lib/words/english.ts`, so change both. `use-frame-messages.ts` sends the frame everything under `marketplace` in the language in use (`marketplace:words`), so renaming a key there breaks older websites or versions of Mue
- `marketplace.names.<file name>` holds the names of our own marketplace widgets. Show a pack's name with `packTitle`, and add a line there for a new widget. `packName` is the name in the file, for comparing
- Placeholders are `{name}`; plurals use `_one` / `_other` keys with `t(key, { count })`
- The language follows the `app.language` setting, so change that, and imports and sync apply too

### Hooks

- `useFrequencyInterval(frequency, due, update)` - checks `isDue` on an interval, pausing while the tab is hidden

## Code Rules

### Do not add comments

Keep code self-explanatory. Use descriptive names instead of comments.

### Space code out

Split code into small groups with blank lines. Never leave a dense block.

- Always use `{}` with `if`, `else`, `for` and `while`, even for a single statement (the `curly` lint rule)
- A `const` arrow function that doesn't fit on one line uses `{}` and `return`
- Always leave a blank line after a group of `const`s, before the code that uses them
- Group `const`s by kind, with a blank line between groups: hooks that read data (`useT`, `useSetting`), then `useState` and `useRef`, then derived values, then functions. Dependencies between them come first. Split a long group by what it is about
- Leave a blank line before and after every multi-line statement, and between groups of related single-line statements

```ts
const [root, section] = pathname.split('/').filter(Boolean);
const tab = root === 'marketplace' ? TAB_TYPES.DISCOVER : root;

if (!tab || !TABS.includes(tab)) {
  return null;
}

const category = section ? (CATEGORY_ALIASES[section] ?? section) : null;

return { tab, section: category };
```

JSX follows the same rule: leave a blank line before and after every multi-line element or `{...}` block (conditions, `.map()`) that has siblings. Single-line siblings stay together.

```tsx
<div className={smallModal}>
  <h1>{title}</h1>
  <p>{description}</p>

  {items.map((item) => (
    <Item key={item.id} item={item} />
  ))}

  {error && <p role="alert">{error}</p>}
  <Button onClick={save}>{t('common.save')}</Button>
</div>
```

### Organise imports

Imports are sorted into groups with a blank line between them: Node built-ins, packages, shared code (`@/components`, `@/hooks`, `@/lib`, `@/utils`, `@/config`...), then `@/app` and `@/features`, then relative imports. `bun run format` does this. It doesn't move side-effect imports such as CSS, so put those last in their own group, unless they have to run first.

### Do not use emojis in code strings

No emojis in console logs, placeholders, or code strings. Exception: user-facing toast notifications may include emojis.

### All user-visible strings must use i18n

Never hardcode user-facing text. Use `const t = useT(); t('greeting.widget.morning')` in components, or `t()` from `@/lib/i18n` elsewhere. Console logs don't need i18n.

### Translation workflow

Add or change strings in `src/i18n/locales/en-GB.json` (the base file) only; other locales come from Weblate. Locale files hold only what a translator wrote, never English copied in by hand; a translation that happens to match English stays, because it counts as translated. How much of each language is translated is not stored: `scripts/language-completion.ts` works it out from the locale files when the page is built (`virtual:language-completion`). Run `bun run translations` after adding, removing or renaming keys: it keeps every file sorted alphabetically and reports keys nothing uses.

### Naming conventions

Concise names without redundant prefixes. `const [open, setOpen] = useState(false)` not `const [isOpen, setIsOpen]`. Exception: `is` prefix is fine for boolean-returning functions (`isValid()`), `has` prefix for boolean properties.

### Branch strategy

`main` is the only long-lived branch and all PRs target it. Betas and releases are `v*` tags that match `version` in `package.json`; pushing one runs `.github/workflows/release.yml`, and stable versions go to the stores.

### Conventional commits

Use `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `style:`, `perf:`. Scopes encouraged: `feat(weather): add hourly forecast`.
