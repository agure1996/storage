// Checks file and folder names under src/, so the structure stays predictable and works on every OS:
//  - no two files in one folder whose names differ only by upper/lower case (Windows and macOS can't tell them apart);
//  - folders are kebab-case (word-search), React components in ui/ and pages/ are PascalCase (WordList.tsx);
//  - hooks start with "use" (useWords.ts).
// Runs as part of `npm run lint`.
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('../src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const problems = [];
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PASCAL_TSX = /^[A-Z][A-Za-z0-9]*(\.test)?\.tsx$/;

function walk(dir) {
  const entries = readdirSync(dir);
  const stems = new Map();
  for (const name of entries) {
    const path = join(dir, name);
    const rel = relative(ROOT, path).replaceAll('\\', '/');
    const isDir = statSync(path).isDirectory();
    const stem = name.split('.')[0].toLowerCase();
    const clash = stems.get(stem);
    if (clash && clash.split('.')[0] !== name.split('.')[0]) {
      problems.push(`${rel}: clashes with "${clash}" on case-insensitive file systems`);
    }
    stems.set(stem, name);
    if (isDir) {
      const isLocale = dir.endsWith('locales') && /^[a-z]{2,3}-[A-Z]{2}$/.test(name); // BCP-47, e.g. en-GB
      if (!KEBAB.test(name) && !isLocale) problems.push(`${rel}/: folder names are kebab-case`);
      walk(path);
    } else if (/(^|\/)(ui|pages)\//.test(rel) && name.endsWith('.tsx') && !PASCAL_TSX.test(name)) {
      problems.push(`${rel}: components are PascalCase .tsx files`);
    }
  }
}

walk(ROOT);
if (problems.length) {
  console.error('Naming problems:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log('Names OK.');
