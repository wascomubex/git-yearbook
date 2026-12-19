<div align="center">

# 🎁 git-yearbook

**Your git history, wrapped.**
A Spotify-Wrapped-style year in review for any git repo, right in your terminal.

[![npm](https://img.shields.io/npm/v/git-yearbook?color=cb3837&logo=npm)](https://www.npmjs.com/package/git-yearbook)
[![CI](https://github.com/wascomubex/git-yearbook/actions/workflows/ci.yml/badge.svg)](https://github.com/wascomubex/git-yearbook/actions/workflows/ci.yml)
![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![node](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

```bash
npx git-yearbook
```

No install, no sign-up, no API keys. It reads your local `git log` and nothing leaves your machine.

</div>

---

<p align="center">
  <img src="https://raw.githubusercontent.com/wascomubex/git-yearbook/main/docs/preview.svg" alt="git-yearbook output: commit stats, coding personality, weekday chart, streaks, top contributors, languages and a contribution heatmap" width="560">
</p>

<p align="center"><sub>Demo output on a sample project. Run it on yours to get your own.</sub></p>

## 📸 Make a card to share

```bash
npx git-yearbook --year 2026 --me --card
```

This opens your yearbook as an image card in the browser. Click **Download PNG** and post it on LinkedIn, X or your story. It's 1080×1350, the portrait size every feed shows in full.

<p align="center">
  <img src="https://raw.githubusercontent.com/wascomubex/git-yearbook/main/docs/card.svg" alt="A git-yearbook share card: coding personality, commits, lines of code, streak, top languages and a heatmap" width="380">
</p>

Pick your colours with `--theme`: `wrapped` (default), `sunset`, `ocean`, `forest`, `midnight` or `neon`.

## 🗂️ Your whole year, across every project

Most of us don't live in one repo. Point git-yearbook at the folder where you keep your code and add `--repos`:

```bash
npx git-yearbook ~/code --repos --year 2026 --me --card
```

It finds every git repo inside, combines your commits into one yearbook, and lists your top projects. The same project cloned twice is only counted once.

## 📈 This year vs last year

With `--year`, git-yearbook also compares against the year before: "▲ 42% more commits than 2025", plus changes in lines and active days. It shows up in the terminal report, the Markdown summary and on the card.

## 🏆 Team awards

Run it on a shared repo and everyone gets something: 🏆 MVP, 🦉 Night Owl, 🐦 Early Bird, ⚔️ Weekend Hero, 🐛 Bug Squasher, 🧹 The Cleaner, 💥 Big Bang and 📅 Most Consistent. Each person wins at most one award, so the whole team gets a mention. Great for a year-end team channel:

```bash
npx git-yearbook --year 2026 --markdown > TEAM-YEARBOOK.md
```

## 🏅 Put a badge on your profile

```bash
npx git-yearbook --me --badge
```

This saves `git-yearbook-badge.svg`, a small badge with your personality, streak and commit count. Commit it to your GitHub profile repo and add `![git yearbook](./git-yearbook-badge.svg)` to its README.

![git yearbook badge example](https://raw.githubusercontent.com/wascomubex/git-yearbook/main/docs/badge.svg)

## ✨ What you get

| | |
|---|---|
| 📊 **The big numbers** | commits, lines added and removed, files touched, active days, contributors |
| 🦉 **Your coding personality** | 13 of them: Night Owl, Early Bird, Weekend Warrior, Friday Deployer, Lunch Break Hacker, Sprinter, The Refactorer, Commit Poet, Minimalist… |
| 💥 **Fun facts** | your biggest commit, longest break, after-midnight commits, Friday-evening pushes, your shortest commit message ever |
| 🕐 **When you code** | commits by weekday, a 24-hour sparkline, your peak day and hour |
| 🔥 **Streaks** | your longest run of consecutive days, and your single busiest day |
| 👥 **Top contributors** | who shipped the most |
| 🏆 **Team awards** | MVP, Night Owl, Bug Squasher and more, one per person |
| 📈 **Year over year** | how this year compares with the last one |
| 🗂️ **Top projects** | with `--repos`, which of your projects got the most love |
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
| `-r, --repos` | Combine every git repo inside the given folder into one yearbook |
| `-n, --top <N>` | How many authors, files and languages to list (default `5`) |
| `--card` | Make a shareable image card (HTML with a PNG download) and open it |
| `-t, --theme <name>` | Card colours: `wrapped`, `sunset`, `ocean`, `forest`, `midnight`, `neon` |
| `--badge` | Make an SVG badge for your profile README |
| `-o, --out <file>` | Where to save the card or badge (a `.svg` path gives the card as a plain SVG) |
| `--no-open` | Save the card without opening a browser |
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

**Does the card upload my stats?** No. The card is a local HTML file, and the PNG is drawn in your own browser.

## 🤝 Contributing

Ideas for new personalities, stats or prettier output are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Preview your changes without a repo:

```bash
npm run demo
npm test
```

If git-yearbook made you smile, a ⭐ helps other people find it.

## License

[MIT](LICENSE)
