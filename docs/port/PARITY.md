# Port parity checklist

Generated from dev on 2026-12-19. Tick an item when the `next` build matches dev's behaviour for it.

## Features
- [ ] background (widget, photo information, options panel and custom images ported; map styles wait)
- [x] greeting (widget and options panel ported)
- [ ] helpers
- [x] marketplace (discover, library, item cards, pack settings, suggested packs)
- [x] message (widget and options panel ported)
- [ ] misc
- [ ] modals
- [x] navbar (widget, notes, todo, apps and options panels ported)
- [x] quicklinks (widget, options panel and link list ported)
- [x] quote (widget, options panel and quote info modal ported)
- [x] search (widget and options panel ported)
- [x] stats (API, options panel and clear dialog ported)
- [x] time (widget, time and date options panels ported)
- [x] weather (widget and options panel ported)
- [x] welcome (flow and every step ported)
- [ ] settings modal (all tabs, search, reset; every section ported (widget order, appearance, language, advanced with custom widgets, experimental, changelog, about); switch, checkbox, radio, slider, text, dropdown, chip select, search input, file upload, colour picker, date picker and location search controls ported; modal shell on Radix Dialog, sidebar, top bar, reminder banner and loading skeleton ported)
- [x] marketplace (browse, install, uninstall, photo/quote packs, presets)
- [x] welcome / onboarding flow
- [ ] import settings (incl. 7.x export files)
- [ ] export settings
- [ ] reset settings
- [ ] i18n: every locale loads, RTL
- [ ] themes: auto / light / dark
- [ ] web build (Vercel) still works without extension APIs
- [ ] Chrome, Firefox, Safari builds

## Storage keys (192 total, 73 with defaults)

Keys marked "(default only)" are read and written through generic settings components (`<Checkbox name=...>` and similar), not literal `localStorage` calls. More keys may be written that way too, so grep the `name=` props of the settings components before closing this list.

Each key needs: a schema entry, a migration from 7.x localStorage, and a decision on whether it goes to storage.sync or storage.local.

### (default only)
- [ ] `authorLink` (default: `true`)
- [ ] `autocompleteProvider` (default: `"google"`)
- [ ] `favouriteEnabled` (default: `true`)
- [x] `hourHand` (default: `true`; no effect since react-clock 6 dropped renderHourHand)
- [x] `minuteHand` (default: `true`)
- [ ] `searchBar` (default: `true`)
- [ ] `searchEngine` (default: `"duckduckgo"`)
- [ ] `showlocation` (default: `true`)
- [x] `weatherEnabled` (default: `false`)

### App.jsx
- [ ] `firstRun`
- [ ] `stats` (default: `false`)
- [ ] `toastDisplayTime` (default: `2500`)

### components/Elements
- [ ] `experimental` (default: `false`)
- [ ] `quicklink_modal_emoji`
- [ ] `quicklink_modal_iconType`
- [ ] `quicklink_modal_icon_url`
- [ ] `quicklink_modal_name`
- [ ] `quicklink_modal_url`
- [ ] `sidebarCollapsed`

### contexts/TranslationContext.jsx
- [ ] `tabName`

### features/background
- [ ] `apiCategories`
- [ ] `apiQuality` (default: `"high"`)
- [ ] `api_pack_cache`
- [ ] `api_packs_ready`
- [x] `background` (default: `true`)
- [x] `backgroundAPI` (default: `"mue"`)
- [x] `backgroundExclude` (default: `"[]"`)
- [x] `backgroundFilter` (default: `"none"`)
- [x] `backgroundFilterAmount` (default: `0`)
- [ ] `backgroundFrequency` (default: `"refresh"`)
- [ ] `backgroundStartTime`
- [x] `backgroundType` (default: `"photo_pack"`)
- [x] `backgroundVideoLoop` (default: `true`)
- [x] `backgroundVideoMute` (default: `true`)
- [ ] `backgroundchange`
- [x] `bgtransition` (default: `true`)
- [x] `blur` (default: `0`)
- [x] `brightness` (default: `90`)
- [ ] `currentBackground`
- [ ] `customBackground` (default: `""`)
- [ ] `customBackgroundColour`
- [ ] `customBackgroundCount`
- [ ] `customImageSort`
- [x] `enabledPacks`
- [x] `favourite`
- [ ] `installed` (default: `"[]"`)
- [x] `mapCrosshair`
- [ ] `nextImage`
- [x] `offlineMode` (default: `false`)
- [ ] `oldBackgroundType`
- [x] `photoInformation` (default: `true`)
- [x] `photoMap` (default: `true`)
- [ ] `photo_packs`
- [ ] `showWelcome` (default: `true`)
- [ ] `theme` (default: `"auto"`)
- [ ] `unsplashCollections`
- [ ] `unsplashRecentPhotoIds`
- [ ] `welcomeImage`
- [ ] `welcomeTab`
- [x] `widgetStyle` (default: `"new"`)

### features/greeting
- [x] `birthday`
- [x] `birthdayage`
- [x] `birthdayenabled`
- [x] `customEvents` (default: `"[{\"id\":\"widgets.greeting.christmas\",\"name\":\"Merry Ch`)
- [x] `defaultGreetingMessage` (default: `true`)
- [x] `events` (default: `true`)
- [ ] `greeting` (default: `true`)
- [ ] `greetingColor`
- [ ] `greetingFont`
- [ ] `greetingFontStyle`
- [ ] `greetingFontWeight`
- [x] `greetingName` (default: `""`)
- [x] `timezone`
- [x] `zoomGreeting`

### features/marketplace
- [x] `addonsViewType`
- [x] `currentPhoto`
- [x] `currentQuote`
- [x] `photoPackQueue`
- [x] `quoteQueue`
- [x] `sortAddons`
- [x] `sortMarketplace`

### features/message
- [x] `message`
- [x] `messages`
- [ ] `showReminder`
- [x] `zoomMessage`

### features/misc
- [x] `customWidgets`
- [x] `order` (default: `"[\"greeting\", \"time\", \"quicklinks\", \"quote\", \"date\`)
- [x] `quicklinksenabled` (default: `false`)
- [x] `timeType` (default: `"digital"`)
- [ ] `uninstalledPacks`
- [ ] `welcomePreview`

### features/modals
- [ ] `quicklinksText`
- [x] `quicklinksnewtab`

### features/navbar
- [ ] `AppsPinned`
- [x] `applinks` (default: `"[]"`)
- [x] `appsEnabled` (default: `false`)
- [x] `appsPinned`
- [ ] `language`
- [x] `navbarHover`
- [x] `notes`
- [x] `notesEnabled` (default: `true`)
- [x] `notesPinned`
- [x] `refresh` (default: `true`)
- [x] `refreshOption`
- [x] `todo`
- [x] `todoEnabled`
- [x] `todoPinned`
- [x] `view` (default: `true`)
- [x] `zoomNavbar`

### features/quicklinks
- [x] `quickLinksStyle`
- [x] `quicklinks` (default: `"[]"`)
- [x] `quicklinks_config`
- [x] `quicklinkstooltip` (default: `true`)
- [x] `zoomQuicklinks`

### features/quote
- [x] `authorDetails` (default: `true`)
- [x] `authorImg` (default: `true`)
- [x] `copyButton` (default: `false`)
- [ ] `customQuote`
- [ ] `customQuoteAuthor`
- [x] `favouriteQuote`
- [x] `favouriteQuoteEnabled` (default: `false`)
- [ ] `oldQuoteType`
- [x] `quote` (default: `true`)
- [ ] `quoteColor`
- [ ] `quoteFont`
- [ ] `quoteFontStyle`
- [ ] `quoteFontWeight`
- [ ] `quoteFrequency` (default: `"refresh"`)
- [ ] `quotePrefetchEnabled`
- [x] `quoteShareButton` (default: `false`)
- [ ] `quoteStartTime`
- [x] `quoteType` (default: `"quote_pack"`)
- [ ] `quote_packs`
- [ ] `quotechange`
- [x] `zoomQuote`

### features/search
- [ ] `autocomplete`
- [x] `searchFocus`
- [x] `voiceSearch`

### features/stats
- [x] `achievementTimestamps`
- [x] `achievements`
- [x] `statsData` (default: `"{}"`)

### features/time
- [ ] `clockColor`
- [ ] `clockFont`
- [ ] `clockFontStyle`
- [ ] `clockFontWeight`
- [x] `date` (default: `"false"`)
- [x] `dateFormat` (default: `"DMY"`)
- [x] `dateType`
- [x] `datenth`
- [x] `datezero` (default: `true`)
- [x] `dayofweek`
- [x] `hourColour`
- [x] `longFormat`
- [x] `minuteColour`
- [x] `secondColour`
- [x] `seconds`
- [x] `shortFormat` (default: `"dots"`)
- [x] `time` (default: `true`)
- [x] `timeformat` (default: `"twentyfourhour"`)
- [x] `weeknumber`
- [x] `zero` (default: `true`)
- [x] `zoomClock`
- [x] `zoomDate`

### features/weather
- [x] `currentWeather`
- [x] `location`
- [x] `tempformat` (default: `"celsius"`)
- [x] `weatherType` (default: `2`)
- [x] `windspeed`
- [x] `zoomWeather`

### utils/customBackgroundDB.js
- [ ] `customBackgroundMigrated`

### utils/experimental.js
- [ ] `debug`
- [ ] `debugtimeout` (default: `0`)

### utils/formatNumber.js
- [ ] `localeFormatting` (default: `true`)

### utils/marketplace
- [ ] `backup_settings`
- [ ] `defaultPacksNeedInstall`
- [ ] `marketplaceDDGProxy` (default: `false`)

### utils/migrations.js
- [ ] `api_migration_completed`
- [ ] `imageQueue`

### utils/quicklinks
- [x] `quicklinks_groups`
- [ ] `quicklinks_version`

### utils/settings
- [ ] `animations` (default: `true`)
- [ ] `customcss`
- [ ] `font`
- [ ] `fontstyle` (default: `"normal"`)
- [ ] `fontweight` (default: `400`)
- [ ] `settingsFont`
- [ ] `settingsFontStyle`
- [ ] `settingsFontWeight`
- [ ] `textBorder` (default: `"new"`)
- [ ] `widgetFont`
- [ ] `widgetFontStyle`
- [ ] `widgetFontWeight`
