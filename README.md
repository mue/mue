![Stop staring at blank tabs. Three Mue pages with different photos, clocks, links and weather](.github/banner.webp)

<h1 align="center">Mue</h1>

<p align="center">Fast, open and free-to-use new tab page for modern browsers.</p>

<p align="center">
  <a href="https://muetab.com">Website</a> ·
  <a href="https://demo.muetab.com">Demo</a> ·
  <a href="https://muetab.com/docs">Documentation</a> ·
  <a href="https://discord.gg/zv8C9F8">Discord</a>
</p>

Mue replaces the empty page in every new tab with a photo, the time and the widgets you choose. There is no account to make, and it doesn't track your browsing.

> [!NOTE]
> The code here is Mue 8.0, which isn't out yet. The stores have Mue 7.6.

## Why Mue?

- **Yours to arrange**: drag widgets anywhere on the page, resize them and restyle them
- **Widgets for your day**: clock, weather, quick links, notes, to-do list, pomodoro timer, countdown and more
- **A new photo as often as you like**: from the Mue library, photo packs or your own pictures
- **Easy to extend**: photo packs, quote packs, widgets and whole setups in the [marketplace](https://muetab.com/marketplace)
- **Open source**: anyone can read the code, suggest changes or translate it

Try it in your browser first with the [demo](https://demo.muetab.com).

## Installing

[![Get Mue for Chrome](./assets/chrome.svg)](https://chromewebstore.google.com/detail/mue/bngmbednanpcfochchhgbkookpiaiaid)
[![Get Mue for Edge](./assets/edge.svg)](https://microsoftedge.microsoft.com/addons/detail/mue/aepnglgjfokepefimhbnibfjekidhmja)
[![Get Mue for Firefox](./assets/firefox.svg)](https://addons.mozilla.org/en-GB/firefox/addon/mue/)

It is also in the [Whale store](https://store.whale.naver.com/detail/ecllekeilcmicbfkkiknfdddbogibbnc). For other browsers, load the files from [GitHub Releases](https://github.com/mue/mue/releases) yourself.

## Development

You need [Bun](https://bun.sh) 1.3 or newer.

```bash
bun install
bun run dev            # opens Chrome with Mue loaded (dev:firefox for Firefox)
bun run dev:web        # runs Mue as a web page
bun run build          # production builds for the web and every browser
bun run test           # unit tests
bun run lint           # oxlint (lint:fix to fix)
bun run format         # oxfmt
bun run translations   # sorts the locale files and lists unused keys
```

[DEVELOPER.md](DEVELOPER.md) helps you find your way around the code.

## Translations

Translate Mue into your language on [Weblate](https://hosted.weblate.org/projects/mue/). Choose the latest version there.

## Help and contributing

Ask questions and share ideas on [Discord](https://discord.gg/zv8C9F8). Found a bug? [Open an issue](https://github.com/mue/mue/issues). For a security problem, follow our [security policy](https://github.com/mue/.github/blob/main/SECURITY.md) instead.

Pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](https://github.com/mue/.github/blob/main/CODE_OF_CONDUCT.md) first.

## Credits

Photos for offline mode are from [Pexels](https://www.pexels.com) and [Unsplash](https://unsplash.com).

## License

[BSD-3-Clause](LICENSE) © The Mue Authors
