const TOKEN = /\s*(\d+(?:\.\d+)?|\.\d+|[-+*/^%()×÷−])/y;
const SAME: Record<string, string> = { '×': '*', '÷': '/', '−': '-' };
const LONGEST = 100;

function tokensOf(text: string) {
  const tokens: string[] = [];

  TOKEN.lastIndex = 0;

  while (TOKEN.lastIndex < text.length) {
    const match = TOKEN.exec(text);

    if (!match) {
      return null;
    }

    tokens.push(SAME[match[1]!] ?? match[1]!);
  }

  return tokens;
}

export function sumOf(input: string): number | null {
  const text = input.trim().replace(/=$/, '').trim();
  const tokens = text.length <= LONGEST ? tokensOf(text) : null;

  if (!tokens || !tokens.some((token) => /[-+*/^%]/.test(token))) {
    return null;
  }

  let position = 0;

  const take = (...wanted: string[]) => {
    return wanted.includes(tokens[position] ?? '') ? tokens[position++] : undefined;
  };

  const value = (): number => {
    if (take('(')) {
      const inside = total();

      return take(')') ? inside : NaN;
    }

    const token = tokens[position++];

    return token && /[\d.]/.test(token) ? Number(token) : NaN;
  };

  const percent = () => {
    let result = value();

    while (take('%')) {
      result /= 100;
    }

    return result;
  };

  const power = (): number => {
    const base = percent();

    return take('^') ? base ** signed() : base;
  };

  const signed = (): number => {
    const sign = take('-', '+');

    if (!sign) {
      return power();
    }

    return sign === '-' ? -signed() : signed();
  };

  const product = () => {
    let result = signed();

    for (let sign = take('*', '/'); sign; sign = take('*', '/')) {
      result = sign === '*' ? result * signed() : result / signed();
    }

    return result;
  };

  const total = (): number => {
    let result = product();

    for (let sign = take('+', '-'); sign; sign = take('+', '-')) {
      result = sign === '+' ? result + product() : result - product();
    }

    return result;
  };

  const result = total();

  if (position !== tokens.length || !Number.isFinite(result)) {
    return null;
  }

  return Number(result.toPrecision(12));
}
