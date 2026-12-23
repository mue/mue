const fs = require('fs');
const path = require('path');

const localesDir = path.join(__dirname, '../src/i18n/locales');
const BASE = 'en-GB';
const ENGLISH_VARIANTS = ['en-US'];

const prune = (translations, base, keepCopies) => {
  const result = {};
  for (const [key, value] of Object.entries(translations)) {
    const baseValue = base[key];
    if (baseValue === undefined) continue;
    if (typeof value === 'object' && typeof baseValue === 'object') {
      const nested = prune(value, baseValue, keepCopies);
      if (Object.keys(nested).length) result[key] = nested;
    } else if (
      typeof value === 'string' &&
      typeof baseValue === 'string' &&
      value.trim() &&
      (keepCopies || value !== baseValue)
    ) {
      result[key] = value;
    }
  }
  return result;
};

for (const dir of [localesDir, path.join(localesDir, 'achievements')]) {
  const base = JSON.parse(fs.readFileSync(path.join(dir, `${BASE}.json`), 'utf8'));
  for (const file of fs.readdirSync(dir)) {
    const locale = path.basename(file, '.json');
    if (!file.endsWith('.json') || locale === BASE) continue;
    const filePath = path.join(dir, file);
    const translations = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const pruned = prune(translations, base, ENGLISH_VARIANTS.includes(locale));
    fs.writeFileSync(filePath, `${JSON.stringify(pruned, null, 2)}\n`);
  }
}

console.log('Locale files pruned against en-GB.json');
