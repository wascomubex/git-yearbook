// A shields.io-style badge for profile READMEs, e.g. [git-yearbook | 🔥 15-day streak · 665 commits].
import { compact } from './card.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Rough Verdana 11px advance widths: good enough to size a badge without a font library.
function textWidth(s) {
  let w = 0;
  for (const ch of s) {
    if (/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(ch)) w += 14;
    else if (/[mwMW@]/.test(ch)) w += 10;
    else if (/[A-Z0-9#%]/.test(ch)) w += 7.5;
    else if (/[ilj.,:;'|!]/.test(ch)) w += 3.5;
    else if (ch === ' ') w += 3.6;
    else w += 6.6;
  }
  return Math.ceil(w);
}

export function badgeText(stats) {
  const p = stats.personality[0];
  const streak = `${stats.streak.length}-day streak`;
  return `${p.emoji} ${p.title} · ${streak} · ${compact(stats.totalCommits)} commits`;
}

export function renderBadge(stats, { label = 'git yearbook', color = '#7c3aed' } = {}) {
  if (!stats.totalCommits) throw new Error('No commits to put on a badge.');
  const value = badgeText(stats);
  const lw = textWidth(label) + 20;
  const vw = textWidth(value) + 20;
  const total = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="20" role="img" aria-label="${esc(label)}: ${esc(value)}">
  <title>${esc(label)}: ${esc(value)}</title>
  <linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
  <clipPath id="r"><rect width="${total}" height="20" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${lw}" height="20" fill="#555"/>
    <rect x="${lw}" width="${vw}" height="20" fill="${color}"/>
    <rect width="${total}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${lw / 2}" y="15" fill="#010101" fill-opacity=".3">${esc(label)}</text>
    <text x="${lw / 2}" y="14">${esc(label)}</text>
    <text x="${lw + vw / 2}" y="15" fill="#010101" fill-opacity=".3">${esc(value)}</text>
    <text x="${lw + vw / 2}" y="14">${esc(value)}</text>
  </g>
</svg>
`;
}
