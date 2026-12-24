# Contributing to Mue

Thanks for your interest in contributing to Mue! We welcome contributions from the community.

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Branch Strategy](#branch-strategy)
- [Making Changes](#making-changes)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)
- [Release Process](#release-process)

## Code of Conduct

Please be respectful and constructive in your interactions with the community. Everyone taking part agrees to follow our [Code of Conduct](https://github.com/mue/.github/blob/main/CODE_OF_CONDUCT.md).

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) >= 1.3.0
- Node.js 22.22.2+, 24.15+ or 26+ (for some tooling)
- Git

### Setup

1. Fork the repository
2. Clone your fork:

   ```bash
   git clone https://github.com/YOUR_USERNAME/mue.git
   cd mue
   ```

3. Install dependencies:

   ```bash
   bun install
   ```

4. Start development server:
   ```bash
   bun run dev
   ```

## Development Workflow

[DEVELOPER.md](DEVELOPER.md) covers the code structure, checks and debugging.

### Scripts

- `bun run dev` - Launch Chrome with the extension loaded and hot reload
- `bun run dev:firefox` - Same, in Firefox
- `bun run dev:web` - Run Mue as a web page, without extension APIs
- `bun run build` - Build the web version and the Chrome, Firefox and Safari extensions
- `bun run test` - Run unit tests
- `bun run typecheck` - Check types
- `bun run lint` - Run oxlint (`lint:fix` to fix issues)
- `bun run format` - Format code with oxfmt

### Testing Your Changes

1. `bun run dev` loads the extension for you. To load a production build instead, run `bun run build`, then:
   - **Chrome/Edge**: Go to `chrome://extensions`, enable Developer mode, click "Load unpacked", select the `build/chrome-mv3` folder
   - **Firefox**: Go to `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on", select `build/firefox-mv3/manifest.json`

2. Test your changes thoroughly across different browsers

## Branch Strategy

`main` is the only long-lived branch. Work on a short-lived branch and open a PR into `main`. Betas and releases are tags, so merging to `main` doesn't publish anything to the stores.

## Making Changes

1. Create a branch from `main`:

   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/your-feature-name
   ```

2. Make your changes following our code style

3. Test your changes locally

4. Commit your changes (see [Commit Messages](#commit-messages))

5. Push to your fork:

   ```bash
   git push origin feature/your-feature-name
   ```

6. Create a Pull Request targeting `main`

## Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/) to keep the history readable.

### Format

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

### Types

- `feat:` - New feature
- `fix:` - Bug fix
- `perf:` - Performance improvement
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks, dependency updates

### Examples

```bash
feat(weather): add hourly forecast widget
fix(greeting): resolve time zone display issue
perf(background): optimize image loading
docs(readme): update installation instructions
chore: bump version to 7.6.0
```

### Breaking Changes

For breaking changes, add `BREAKING CHANGE:` in the commit body:

```bash
feat(api): change settings storage format

BREAKING CHANGE: Settings format has changed. Users will need to reconfigure their settings.
```

## Pull Request Process

1. **Fill out the PR template** completely

2. **Ensure CI passes**: lint, formatting, types, unit tests and the build

3. **Get a review** from a maintainer

4. **Address review feedback**

5. **Wait for merge** - maintainers will merge when ready

### PR Guidelines

- Keep PRs focused on a single feature/fix
- Include screenshots/videos for UI changes
- Update documentation if needed
- Link related issues
- Test on multiple browsers

## Release Process

### Version Numbering

We follow [Semantic Versioning](https://semver.org/):

- **Major** (8.0.0): Breaking changes, major feature overhauls
- **Minor** (7.6.0): New features, backward-compatible
- **Patch** (7.5.1): Bug fixes, small improvements

### Releasing (Maintainers Only)

1. Set `version` in `package.json`, such as `8.0.0-beta.1` or `8.0.0`, and merge it to `main`. The Safari project picks it up on the next Safari build.
2. Tag that commit with the same version:
   ```bash
   git checkout main
   git pull origin main
   git tag v8.0.0
   git push origin v8.0.0
   ```

The Release workflow checks the tag matches `package.json`, builds the extension and creates a GitHub release with generated notes. A version with a suffix, such as `v8.0.0-beta.1`, stops there as a pre-release. A stable version is also submitted to the Chrome, Firefox and Edge stores.

If one store fails, submit to it by hand. Re-running the job uploads to all three again, and stores reject a version they already have.

To check the store credentials without uploading, run the Release workflow by hand from the Actions tab. The secrets it needs are listed in `.github/workflows/release.yml`.

### Hotfixes (Maintainers Only)

If `main` has changes that aren't ready to ship, branch from the last release tag, fix the bug, raise the patch version and tag that branch. Then open a PR to bring the fix into `main`.

## Questions?

- 💬 Join our [Discord](https://discord.gg/zv8C9F8) (if available)
- 📧 Email: hello@muetab.com
- 🐛 Report bugs: [GitHub Issues](https://github.com/mue/mue/issues)

## License

By contributing, you agree that your contributions will be licensed under the BSD-3-Clause License.
