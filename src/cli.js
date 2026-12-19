import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { readGitLog, repoName, WrappedError } from './git.js';
import { parseLog } from './parse.js';
import { computeStats, filterByYear } from './stats.js';
import { renderMarkdown, renderTerminal } from './render.js';

const HELP = `
  git-yearbook: your git history, wrapped.

  Usage
    npx git-yearbook [path] [options]
    git yearbook [options]              (once installed globally)

  Options
    -y, --year <YYYY>      Only this calendar year (e.g. --year 2026)
    -s, --since <date>     Only commits after a date ("2026-01-01", "3 months ago")
    -u, --until <date>     Only commits before a date
    -a, --author <who>     Only commits by a name or email (substring/regex)
        --me               Only your commits (uses git config user.email)
        --all              Include all branches, not just the current one
    -n, --top <N>          How many authors/files/languages to list (default 5)
        --json             Print raw stats as JSON
        --markdown         Print a shareable Markdown summary
        --no-color         Disable colors (also respects NO_COLOR)
    -h, --help             Show this help
    -v, --version          Show version

  Examples
    npx git-yearbook                     # this repo, all time
    npx git-yearbook --year 2026 --me    # your 2026 in this repo
    npx git-yearbook ~/code/app --since "6 months ago"
    npx git-yearbook --markdown > YEARBOOK.md
`;

function version() {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  return pkg.version;
}

export function parseCliArgs(argv) {
  const noColor = argv.includes('--no-color');
  const { values, positionals } = parseArgs({
    args: argv.filter((a) => a !== '--no-color' && a !== '--color'),
    allowPositionals: true,
    options: {
      year: { type: 'string', short: 'y' },
      since: { type: 'string', short: 's' },
      until: { type: 'string', short: 'u' },
      author: { type: 'string', short: 'a' },
      me: { type: 'boolean' },
      all: { type: 'boolean' },
      top: { type: 'string', short: 'n' },
      json: { type: 'boolean' },
      markdown: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });

  let year;
  if (values.year !== undefined) {
    year = Number(values.year);
    if (!Number.isInteger(year) || year < 1970 || year > 2200) {
      throw new WrappedError(`--year must be a 4-digit year, got "${values.year}"`);
    }
  }
  let top = 5;
  if (values.top !== undefined) {
    top = Number(values.top);
    if (!Number.isInteger(top) || top < 1 || top > 100) throw new WrappedError(`--top must be 1-100, got "${values.top}"`);
  }
  if (positionals.length > 1) throw new WrappedError(`Expected at most one path, got: ${positionals.join(' ')}`);

  return { ...values, year, top, noColor, path: resolve(positionals[0] || '.') };
}

async function userEmail(cwd) {
  const { execFileSync } = await import('node:child_process');
  try {
    return execFileSync('git', ['config', 'user.email'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    throw new WrappedError('--me needs `git config user.email` to be set.');
  }
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function run(argv = process.argv.slice(2), { stdout = process.stdout, env = process.env } = {}) {
  const opts = parseCliArgs(argv);
  if (opts.help) return void stdout.write(HELP);
  if (opts.version) return void stdout.write(version() + '\n');

  let author = opts.author;
  if (opts.me) author = escapeRegex(await userEmail(opts.path));

  // For --year we filter by the author's local date ourselves instead of passing
  // --since/--until to git: git stops walking history at the first commit older than
  // --since, so a rebased or cherry-picked commit with an old date hides everything behind it.
  const since = opts.year ? undefined : opts.since;
  const until = opts.year ? undefined : opts.until;

  let commits = parseLog(readGitLog({ cwd: opts.path, since, until, author, all: opts.all }));
  if (opts.year) commits = filterByYear(commits, opts.year);

  const stats = computeStats(commits, { top: opts.top });
  const repo = repoName(opts.path);
  const label = opts.year
    ? String(opts.year)
    : opts.since || opts.until
      ? [opts.since && `since ${opts.since}`, opts.until && `until ${opts.until}`].filter(Boolean).join(' ')
      : 'all time';

  if (opts.json) return void stdout.write(JSON.stringify({ repo, label, ...stats }, null, 2) + '\n');
  if (opts.markdown) return void stdout.write(renderMarkdown(stats, { repo, label }));

  const color = !opts.noColor && !('NO_COLOR' in env) && (env.FORCE_COLOR ? true : Boolean(stdout.isTTY));
  stdout.write(renderTerminal(stats, { repo, label, color }) + '\n');
}
