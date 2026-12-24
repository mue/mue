type Props = { text: string };

export function SteadyDigits({ text }: Props) {
  return [...text].map((character, index) => {
    if (!/\d/.test(character)) {
      return character;
    }

    return (
      <span key={index} className="inline-block w-[1ch] text-center">
        {character}
      </span>
    );
  });
}
