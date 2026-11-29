// Stops `npm run dev` early, with a clear message, when package.json lists a library that isn't installed yet.
// Happens after pulling code that added a dependency: package.json changed, but node_modules on this machine didn't.
import { existsSync, readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const wanted = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
const missing = wanted.filter((name) => !existsSync(new URL(`../node_modules/${name}/package.json`, import.meta.url)));

if (missing.length) {
  console.error(`Not installed yet: ${missing.join(', ')}`);
  console.error('package.json asks for them, but node_modules on this machine does not have them.');
  console.error('Run:  npm install   then start again.');
  process.exit(1);
}
