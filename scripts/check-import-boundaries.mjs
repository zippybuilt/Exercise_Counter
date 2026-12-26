import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC_ROOT = new URL('../src', import.meta.url).pathname;

const RULES = [
  {
    layer: 'domain',
    forbidden: [
      /from ['"]react/,
      /from ['"].*\/ui\//,
      /from ['"].*\/data\//,
      /from ['"].*\/platform\//,
    ],
  },
  {
    layer: 'data',
    forbidden: [/from ['"]react/, /from ['"].*\/ui\//],
  },
  {
    layer: 'platform',
    forbidden: [/from ['"]react/, /from ['"].*\/ui\//, /from ['"].*\/data\//],
  },
  {
    layer: 'ui',
    forbidden: [/localStorage/, /from ['"].*\/data\//],
  },
  {
    layer: 'app',
    forbidden: [/from ['"]react-dom/],
  },
];

function walk(dir) {
  const entries = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      entries.push(...walk(path));
    } else if (
      /\.(ts|tsx)$/.test(name) &&
      !name.endsWith('.test.ts') &&
      !name.endsWith('.test.tsx')
    ) {
      entries.push(path);
    }
  }
  return entries;
}

const violations = [];

for (const file of walk(SRC_ROOT)) {
  const relativePath = relative(SRC_ROOT, file);
  const layer = relativePath.split('/')[0];
  const rule = RULES.find((item) => item.layer === layer);
  if (!rule) {
    continue;
  }
  const source = readFileSync(file, 'utf8');
  for (const pattern of rule.forbidden) {
    if (pattern.test(source)) {
      violations.push(`${relativePath} violates ${layer} boundary: ${pattern}`);
    }
  }
}

if (violations.length > 0) {
  console.error(violations.join('\n'));
  process.exit(1);
}

console.log('Import boundaries OK');
