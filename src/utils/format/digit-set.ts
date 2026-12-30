const isDigit = (character: string) => /^\p{Nd}$/u.test(character);

export function digitSet(character: string) {
  if (!isDigit(character)) {
    return null;
  }

  let zero = character.codePointAt(0)!;

  while (isDigit(String.fromCodePoint(zero - 1))) {
    zero -= 1;
  }

  return Array.from({ length: 10 }, (_, value) => String.fromCodePoint(zero + value));
}
