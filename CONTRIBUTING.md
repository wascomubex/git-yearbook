# Contributing to git-yearbook

Thanks for helping! This project has one rule that keeps it fast and trustworthy: **zero runtime dependencies.** Node's standard library only.

## Setup

```bash
git clone https://github.com/wascomubex/git-yearbook.git
cd git-yearbook
npm test           # unit tests + an end-to-end run against a throwaway repo
npm run demo       # render the report on synthetic data
node bin/git-yearbook.js ~/code/some-repo   # try it on a real repo
```

## Where things live

| File | Job |
|---|---|
| `src/git.js` | runs `git log` and turns git errors into friendly messages |
| `src/parse.js` | parses raw log output into commit objects |
| `src/stats.js` | all the maths: streaks, languages, personalities |
| `src/render.js` | terminal and Markdown output |
| `src/cli.js` | flags and wiring |

## Good first contributions

- **A new personality.** Add it in `personality()` in `src/stats.js`, with a test.
- **More languages.** Extend the `LANGUAGES` map.
- **A new stat.** Compute it in `computeStats`, show it in `renderTerminal` and `renderMarkdown`, and test it.

## Pull requests

- Keep PRs focused, and add or update tests.
- Run `npm test` before pushing. CI runs on Linux, macOS and Windows.
- Paste a before/after of the terminal output for visual changes.
