export const DAY_PARTS = ['morning', 'afternoon', 'evening', 'night'] as const;

export type DayPart = (typeof DAY_PARTS)[number];

export function dayPartOf(date: Date): DayPart {
  const hour = date.getHours();

  if (hour >= 22 || hour < 5) {
    return 'night';
  }

  if (hour < 12) {
    return 'morning';
  }

  return hour < 18 ? 'afternoon' : 'evening';
}
