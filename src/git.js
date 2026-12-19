import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export class WrappedError extends Error {}

const FORMAT = '%x1e%H%x1f%an%x1f%ae%x1f%aI%x1f%s';

/**
 * Run `git log` in `cwd` and return the raw output.
 * Each commit starts with \x1e; header fields are separated by \x1f,
 * followed by `--numstat` lines (added\tdeleted\tpath).
 */
export function readGitLog({ cwd = process.cwd(), since, until, author, authorIsLiteral = false, all = false } = {}) {
  const args = ['log', '--no-merges', '--no-color', `--pretty=format:${FORMAT}`, '--numstat'];
  if (since) args.push(`--since=${since}`);
  if (until) args.push(`--until=${until}`);
  if (author) args.push(`--author=${author}`);
  // git's default regex flavour treats `\+` as "one or more", so an escaped email such as
  // 123+name@users.noreply.github.com never matches. Literal authors use --fixed-strings instead.
  if (author && authorIsLiteral) args.push('--fixed-strings');
  if (all) args.push('--all');

  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 1024 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new WrappedError('git is not installed or not on your PATH. Get it at https://git-scm.com');
    }
    const stderr = String(err.stderr || '');
    if (/not a git repository/i.test(stderr)) {
      const inside = findRepos(cwd, 2).length;
      const hint = inside
        ? `This folder has ${inside} repo${inside === 1 ? '' : 's'} inside it. To combine them all: git-yearbook "${cwd}" --repos`
        : 'Run git-yearbook inside a repo, or pass a path: git-yearbook ~/code/my-project';
      throw new WrappedError(`Not a git repository: ${cwd}\n${hint}`);
    }
    if (/does not have any commits/i.test(stderr)) return '';
    throw new WrappedError(stderr.trim() || err.message);
  }
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'vendor', 'dist', 'build', 'out', '.next', '.cache', 'target', '.venv', 'venv', '__pycache__', 'AppData', 'Library']);

/**
 * Find git repositories under `root`, up to `depth` folders deep. A folder that is a
 * repo is not searched further (its submodules and nested clones belong to it).
 */
export function findRepos(root, depth = 3) {
  const found = [];
  const walk = (dir, level) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return; // unreadable folder: skip it quietly
    }
    if (entries.some((e) => e.name === '.git')) {
      found.push(dir);
      return;
    }
    if (level >= depth) return;
    for (const e of entries) {
      if (e.isDirectory() && !e.isSymbolicLink() && !SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) walk(join(dir, e.name), level + 1);
    }
  };
  walk(root, 0);
  return found.sort();
}

/** Best-effort repo name: the top-level folder name. */
export function repoName(cwd = process.cwd()) {
  try {
    const top = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }).trim();
    return top.split(/[\\/]/).filter(Boolean).pop() || 'repo';
  } catch {
    return cwd.split(/[\\/]/).filter(Boolean).pop() || 'repo';
  }
}
