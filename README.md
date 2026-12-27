![Mue banner](.github/banner.webp)

<h1 align="center">Mue</h1>

<p align="center">Fast, open and free-to-use new tab page for modern browsers.</p>

<p align="center">
  <a href="https://muetab.com">Website</a> ·
  <a href="https://demo.muetab.com">Demo</a> ·
  <a href="https://muetab.com/docs">Documentation</a> ·
  <a href="https://discord.gg/zv8C9F8">Discord</a>
</p>

Mue replaces your default tab with a customisable dashboard built in React.

## Features

- **Widgets**: with the ability to resize, move and hide them, including a clock, weather, quick links, notes, to-do list, pomodoro timer, countdown and more
- **Customisable**: choose from a variety of layouts, themes and fonts
- **Photo backgrounds and quotes**: From our own curated collection or from external sources like Unsplash
- **Extendable**: photo packs, quote packs, widgets and setups in the [marketplace](https://muetab.com/marketplace)
- **Open source**: All components are open-source under permissive licenses

Try it without installing on our [demo](https://demo.muetab.com).

## Installing

[![Get Mue for Chrome](./assets/chrome.svg)](https://chromewebstore.google.com/detail/mue/bngmbednanpcfochchhgbkookpiaiaid)
[![Get Mue for Edge](./assets/edge.svg)](https://microsoftedge.microsoft.com/addons/detail/mue/aepnglgjfokepefimhbnibfjekidhmja)
[![Get Mue for Firefox](./assets/firefox.svg)](https://addons.mozilla.org/en-GB/firefox/addon/mue/)

Mue is also available in the [Whale store](https://store.whale.naver.com/detail/ecllekeilcmicbfkkiknfdddbogibbnc). For other browsers, sideload the extension from [GitHub Releases](https://github.com/mue/mue/releases).

## Development

Requirements: [Bun](https://bun.sh).

```bash
bun install
bun run dev            # opens Chrome with Mue loaded (dev:firefox for Firefox)
bun run dev:web        # runs Mue on localhost
bun run build
bun run test
bun run lint           # (also available: lint:fix)
bun run format
bun run translations   # sorts the locale files and lists unused keys
```

## Translations

Translate Mue into your language on [Weblate](https://hosted.weblate.org/projects/mue/).

## Help and contributing

Ask questions and share ideas on [Discord](https://discord.gg/zv8C9F8). Found a bug? [Open an issue](https://github.com/mue/mue/issues). For a security issue, follow our [security policy](https://github.com/mue/.github/blob/main/SECURITY.md) instead.

Pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](https://github.com/mue/.github/blob/main/CODE_OF_CONDUCT.md) first.

## Credits

Offline mode photos are sourced from [Pexels](https://www.pexels.com) and [Unsplash](https://unsplash.com).

## License

[BSD-3-Clause](LICENSE)
