const TOKEN =
  /url\([^)"']*\)|\/\*[\s\S]*?(\*\/|$)|"(\\[\s\S]|[^"\\\n])*"?|'(\\[\s\S]|[^'\\\n])*'?|[{};]|[\s\S]/g;

const LEADING = /^(\/\*[\s\S]*?\*\/\s*)*@(charset|import|namespace)\b/i;

export const importsFirst = (rules: string[]) => {
  return rules.toSorted((a, b) => Number(LEADING.test(b)) - Number(LEADING.test(a)));
};

export function rulesOf(css: string) {
  const rules: string[] = [];

  let depth = 0;
  let rule = '';
  let open = false;

  for (const [token] of css.matchAll(TOKEN)) {
    rule += token;

    if (token.startsWith('/*') && !token.endsWith('*/')) {
      open = true;
    }

    if (token === '{') {
      depth += 1;
    } else if (token === '}') {
      depth -= 1;
    }

    if (depth === 0 && (token === '}' || token === ';')) {
      rules.push(rule.trim());
      rule = '';
    }
  }

  if (depth !== 0 || open) {
    return null;
  }

  return [...rules, rule.trim()].filter(Boolean);
}
