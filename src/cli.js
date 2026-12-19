import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { readGitLog, repoName, WrappedError } from './git.js';
import { parseLog } from './parse.js';
import { computeStats, filterByYear } from './stats.js';
import { renderMarkdown, renderTerminal } from './render.js';
import { renderCardHtml, renderCardSvg } from './card.js';
import { renderBadge } from './badge.js';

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
        --card             Make a shareable image card and open it in your browser
        --badge            Make an SVG badge for your GitHub profile README
    -o, --out <file>       Where to save the card or badge
        --no-open          Save the card without opening the browser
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
    npx git-yearbook --year 2026 --me --card   # an image to post
    npx git-yearbook --me --badge              # a badge for your profile
`;

function version() {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  return pkg.version;
}

export function parseCliArgs(argv) {
  const noColor = argv.includes('--no-color');
  const noOpen = argv.includes('--no-open');
  const { values, positionals } = parseArgs({
    args: argv.filter((a) => !['--no-color', '--color', '--no-open'].includes(a)),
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
      card: { type: 'boolean' },
      badge: { type: 'boolean' },
      out: { type: 'string', short: 'o' },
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
  if (values.card && values.badge) throw new WrappedError('Use --card or --badge, not both at once.');
  if (values.out && !values.card && !values.badge) throw new WrappedError('--out only works with --card or --badge.');

  return { ...values, year, top, noColor, noOpen, path: resolve(positionals[0] || '.') };
}

/** Open a file with the system's default app. Best effort: failures are ignored. */
function openFile(file) {
  const win = process.platform === 'win32';
  const [cmd, args] =
    win ? ['cmd', ['/c', 'start', '""', `"${file}"`]]
      : process.platform === 'darwin' ? ['open', [file]]
        : ['xdg-open', [file]];
  try {
    // On Windows `start` needs its quoting passed through untouched, so paths with spaces work.
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: win });
    child.on('error', () => {});
    child.unref();
    return true;
  } catch {
    return false;
  }
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'repo';

async function userEmail(cwd) {
  const { execFileSync } = await import('node:child_process');
  try {
    return execFileSync('git', ['config', 'user.email'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    throw new WrappedError('--me needs `git config user.email` to be set.');
  }
}

export async function run(argv = process.argv.slice(2), { stdout = process.stdout, env = process.env } = {}) {
  const opts = parseCliArgs(argv);
  if (opts.help) return void stdout.write(HELP);
  if (opts.version) return void stdout.write(version() + '\n');

  let author = opts.author;
  let authorIsLiteral = false;
  if (opts.me) {
    // git matches --author against "Name <email>", so the brackets pin it to the whole address.
    author = `<${await userEmail(opts.path)}>`;
    authorIsLiteral = true;
  }

  // For --year we filter by the author's local date ourselves instead of passing
  // --since/--until to git: git stops walking history at the first commit older than
  // --since, so a rebased or cherry-picked commit with an old date hides everything behind it.
  const since = opts.year ? undefined : opts.since;
  const until = opts.year ? undefined : opts.until;

  let commits = parseLog(readGitLog({ cwd: opts.path, since, until, author, authorIsLiteral, all: opts.all }));
  if (opts.year) commits = filterByYear(commits, opts.year);

  const stats = computeStats(commits, { top: opts.top });
  const repo = repoName(opts.path);
  const label = opts.year
    ? String(opts.year)
    : opts.since || opts.until
      ? [opts.since && `since ${opts.since}`, opts.until && `until ${opts.until}`].filter(Boolean).join(' ')
      : 'all time';

  if ((opts.card || opts.badge) && !stats.totalCommits) {
    throw new WrappedError(`No commits found for ${label}, so there's nothing to put on a ${opts.card ? 'card' : 'badge'}.`);
  }

  if (opts.card) {
    const base = `git-yearbook-${slug(repo)}${opts.year ? '-' + opts.year : ''}`;
    // Default to the temp folder so the card never leaves a stray file in the user's repo.
    const file = opts.out ? resolve(opts.out) : join(tmpdir(), `${base}.html`);
    const svg = renderCardSvg(stats, { repo, label });
    writeFileSync(file, /\.svg$/i.test(file) ? svg : renderCardHtml(svg, { title: `${repo} · git yearbook`, fileName: base }), 'utf8');
    const opened = !opts.noOpen && !env.CI && /\.html$/i.test(file) && openFile(file);
    stdout.write(`\n  🎁 Your yearbook card is ready: ${file}\n`);
    stdout.write(opened ? '     Opening it in your browser. Click "Download PNG" and share it.\n\n' : '     Open it in a browser, click "Download PNG", and share it.\n\n');
    return;
  }

  if (opts.badge) {
    const file = resolve(opts.out || 'git-yearbook-badge.svg');
    writeFileSync(file, renderBadge(stats), 'utf8');
    stdout.write(`\n  🏅 Badge saved: ${file}\n     Commit it to your profile repo and add this to its README:\n\n     ![git yearbook](./${file.split(/[\\/]/).pop()})\n\n`);
    return;
  }

  if (opts.json) return void stdout.write(JSON.stringify({ repo, label, ...stats }, null, 2) + '\n');
  if (opts.markdown) return void stdout.write(renderMarkdown(stats, { repo, label }));

  const color = !opts.noColor && !('NO_COLOR' in env) && (env.FORCE_COLOR ? true : Boolean(stdout.isTTY));
  stdout.write(renderTerminal(stats, { repo, label, color }) + '\n');
}
