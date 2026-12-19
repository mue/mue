// Copies the WXT Safari build into the Xcode project's Resources folder.
import fs from 'node:fs';
import path from 'node:path';

const from = path.resolve('build/safari-mv3');
const to = path.resolve('safari/Mue Extension/Resources');

for (const entry of fs.readdirSync(to)) {
  fs.rmSync(path.join(to, entry), { recursive: true, force: true });
}
fs.cpSync(from, to, { recursive: true });
console.log(`Copied ${path.relative('.', from)} to ${path.relative('.', to)}`);
