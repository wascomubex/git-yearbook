<div align="center">

# 🎁 git-yearbook

**Your git history, wrapped.**
A Spotify-Wrapped-style year in review for any git repo, right in your terminal.

[![npm](https://img.shields.io/npm/v/git-yearbook?color=cb3837&logo=npm)](https://www.npmjs.com/package/git-yearbook)
[![CI](https://github.com/wascomubex/git-wrapped/actions/workflows/ci.yml/badge.svg)](https://github.com/wascomubex/git-wrapped/actions/workflows/ci.yml)
![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![node](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

```bash
npx git-yearbook
```

No install, no sign-up, no API keys. It reads your local `git log` and nothing leaves your machine.

</div>

---

```
  git yearbook · demo-project · 2026
  ════════════════════════════════════════════════════════

        665  commits
    +40,576  lines added   -19,120 lines removed
        263  active days  (Jan 7, 2026 → Dec 31, 2026)
          4  contributors

  Your coding personality
  ────────────────────────────────────────────────────────
  🏃  Marathoner  — a 15-day commit streak

  When you code
  ────────────────────────────────────────────────────────
  Mon  ███████████████████████████████    117
  Tue  ██████████████████████████         98
  Wed  ████████████████████████           90
  Thu  ███████████████████████████████    119
  Fri  ██████████████████████████████████ 130
  Sat  █████████████                      51
  Sun  ████████████████                   60

  hour ▇▆       ▆▆▇▅▇▇█▇▇█  ▆▇▇
       0     6     12    18   23
  Peak: Fridays around 6pm

  Streaks & big days
  ────────────────────────────────────────────────────────
  🔥 Longest streak   15 days  Jul 3, 2026 → Jul 17, 2026
  🚀 Busiest day      7 commits  on Mar 3, 2026

  Top languages
  ────────────────────────────────────────────────────────
  TypeScript     ██████████████                  47%
  CSS            ████                            15%
  JSON           ████                            13%

  Your year in squares
  ────────────────────────────────────────────────────────
      Jan  Feb Mar Apr May  Jun Jul Aug  Sep Oct  Nov Dec
      ···░·▒·░▒·▓░·▒░░·····░░▒▒▒▒▒▒▒··░░░░··░░░░░▒▒▒░··▒▒░
  Mon ··▒░·▓▓▒▒░▓██░▒·░··░··▒▓▒░░█░█▒▓▒▒▒·░·░··░▓▓▓█░█··▓▓
      ····░·▒▒░██▒▒▒▒▒····▒░▒░░█▓█░░▓▒░░▒·▒░·▒···▒▒·█░░▓·░
  Wed ·░▒▒▓·▒·▓·░░▒▒·▒·▒░░▒▒░▒·▒·▒▒·▒▓▒·▒░▒▒░░▒▒▒▓··▓▓·░·▒
      ···▒░▓▒█▒▓▒░▓░░··▒░░▒▒▒▒▒▒·▒██▓▓░▒░·▒·▒▒···▒▓█▓░▓▒▒▒
  Fri ·▒·░▓▓▓█▓▒·█▒▒▒▒▒··░▒·▓▒▓▒█▓▓▓▓░··░░░▒░░·░▒▒▒▓▓▒▒▒░
      ··░▒▒·▒·▒▒▒··░░░░···░░·▒·░▒▒··▒·▒·····░··▒▒░·▒░·▒▒░
```

<sub>Trimmed. The real thing also shows top contributors, most-edited files and your favourite commit words, all in color.</sub>

## ✨ What you get

| | |
|---|---|
| 📊 **The big numbers** | commits, lines added and removed, files touched, active days, contributors |
| 🦉 **Your coding personality** | Night Owl, Early Bird, Weekend Warrior, Marathoner, Bug Hunter, Nine-to-Fiver… |
| 🕐 **When you code** | commits by weekday, a 24-hour sparkline, your peak day and hour |
| 🔥 **Streaks** | your longest run of consecutive days, and your single busiest day |
| 👥 **Top contributors** | who shipped the most |
| 🧠 **Top languages** | by lines changed, with lockfiles, `dist/` and minified files ignored |
| 📁 **Hot files** | the files you couldn't stop touching |
| 💬 **Commit messages** | average length, % of fixes, your favourite words |
| 🟩 **Contribution heatmap** | a GitHub-style year of squares, in your terminal |

## 🚀 Usage

Run it inside any git repo:

```bash
npx git-yearbook                       # this repo, all time
npx git-yearbook --year 2026           # one calendar year
npx git-yearbook --year 2026 --me      # just your commits
npx git-yearbook ~/code/my-app         # any repo, by path
npx git-yearbook --since "6 months ago"
npx git-yearbook --author "ada@"       # filter by name or email
```

Or install it once. Because the binary is named `git-yearbook`, git picks it up as a subcommand:

```bash
npm install -g git-yearbook
git yearbook --year 2026
```

### Share it

```bash
npx git-yearbook --markdown > YEARBOOK.md   # a tidy table for your README, blog or PR
npx git-yearbook --json                    # raw stats for your own charts and bots
```

### Options

| Flag | What it does |
|---|---|
| `-y, --year <YYYY>` | Only commits from this calendar year (in each author's local time) |
| `-s, --since <date>` | Only commits after a date: `2026-01-01`, `"3 months ago"` |
| `-u, --until <date>` | Only commits before a date |
| `-a, --author <who>` | Only commits whose author name or email matches |
| `--me` | Only your commits (uses `git config user.email`) |
| `--all` | Include every branch, not just the current one |
| `-n, --top <N>` | How many authors, files and languages to list (default `5`) |
| `--json` | Print raw stats as JSON |
| `--markdown` | Print a shareable Markdown summary |
| `--no-color` | Plain output (`NO_COLOR` and piping are respected automatically) |

## 🧩 Use it as a library

```js
import { readGitLog, parseLog, computeStats, renderMarkdown } from 'git-yearbook';

const commits = parseLog(readGitLog({ cwd: '/path/to/repo', since: '2026-01-01' }));
const stats = computeStats(commits);
console.log(stats.streak, stats.personality);
console.log(renderMarkdown(stats, { repo: 'my-repo', label: '2026' }));
```

## ❓ FAQ

**Is my code sent anywhere?** No. git-yearbook runs `git log` locally and does the maths in Node. There are no network calls, no telemetry and no dependencies.

**Why do times look different from GitHub?** Hours and days use each *author's* local clock. A commit at 11pm in Berlin counts as a late-night commit wherever you run the tool. That's what makes the Night Owl badge accurate.

**It's slow on a huge monorepo.** Narrow the range with `--year` or `--since`. git-yearbook streams one `git log --numstat` call, so it's usually git itself doing the work.

**Merge commits?** They're excluded, so they don't double-count lines.

## 🤝 Contributing

Ideas for new personalities, stats or prettier output are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Preview your changes without a repo:

```bash
npm run demo
npm test
```

If git-yearbook made you smile, a ⭐ helps other people find it.

## License

[MIT](LICENSE)
