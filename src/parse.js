/**
 * Parse raw `git log --pretty=format:%x1e%H%x1f%an%x1f%ae%x1f%aI%x1f%s --numstat` output.
 * @returns {{hash:string,name:string,email:string,date:string,subject:string,files:{path:string,added:number,deleted:number,binary:boolean}[]}[]}
 */
export function parseLog(raw) {
  const commits = [];
  if (!raw) return commits;

  for (const chunk of raw.split('\x1e')) {
    if (!chunk.trim()) continue;
    const lines = chunk.split(/\r?\n/);
    const [hash, name = '', email = '', date, ...rest] = lines[0].split('\x1f');
    if (!hash || !date || !/^\d{4}-\d{2}-\d{2}T\d{2}/.test(date)) continue;

    const files = [];
    for (let i = 1; i < lines.length; i++) {
      const m = lines[i].match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
      if (!m) continue;
      const binary = m[1] === '-';
      files.push({
        path: normalizePath(m[3]),
        added: binary ? 0 : Number(m[1]),
        deleted: binary ? 0 : Number(m[2]),
        binary,
      });
    }

    commits.push({
      hash,
      name: name.trim() || 'Unknown',
      email: email.trim().toLowerCase(),
      date,
      subject: rest.join('\x1f'),
      files,
    });
  }
  return commits;
}

/** Resolve numstat rename notation (`src/{a => b}/x.js`, `old => new`) to the new path. */
export function normalizePath(p) {
  const brace = p.match(/^(.*)\{(.*) => (.*)\}(.*)$/);
  if (brace) return (brace[1] + brace[3] + brace[4]).replace(/\/{2,}/g, '/');
  const arrow = p.match(/^(.*) => (.*)$/);
  if (arrow) return arrow[2];
  return p;
}

/**
 * Pull the author's *local* calendar day, hour and weekday out of an ISO-8601 date
 * like `2024-03-05T23:14:02+01:00`. We deliberately ignore the offset: a commit at
 * 11pm in Berlin is a late-night commit, wherever you run the tool.
 */
export function localParts(iso) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2})/);
  if (!m) throw new Error(`Bad date: ${iso}`);
  const [, y, mo, d, h] = m;
  return {
    day: `${y}-${mo}-${d}`,
    year: Number(y),
    hour: Number(h),
    weekday: new Date(Date.UTC(+y, +mo - 1, +d)).getUTCDay(),
  };
}
