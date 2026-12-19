// Regenerates the README's example card and badge from the deterministic demo data.
// Usage: node scripts/docs-images.js
import { writeFileSync } from 'node:fs';
import { computeStats } from '../src/stats.js';
import { renderCardSvg } from '../src/card.js';
import { renderBadge } from '../src/badge.js';
import { syntheticCommits } from './demo.js';

const stats = computeStats(syntheticCommits());
writeFileSync(new URL('../docs/card.svg', import.meta.url), renderCardSvg(stats, { repo: 'demo-project', label: '2026' }));
writeFileSync(new URL('../docs/badge.svg', import.meta.url), renderBadge(stats));
console.log('Wrote docs/card.svg and docs/badge.svg');
