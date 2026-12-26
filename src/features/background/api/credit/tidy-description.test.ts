import { describe, expect, it } from 'vitest';

import { tidyDescription } from '@/features/background/api/credit/tidy-description';

describe('tidyDescription', () => {
  it.each([
    [
      'Roadtripping in Iasi, Romania. -- https://www.buymeacoffee.com/vladhilitanu -- If you appreciate my work, give it a shout and buy me a coffee.',
      'Roadtripping in Iasi, Romania.',
    ],
    ['Sunset over the Alps https://example.com/alps', 'Sunset over the Alps'],
    ['Foggy morning\nFollow me on Instagram @someone', 'Foggy morning'],
    ['Lake Bled #slovenia #travel', 'Lake Bled'],
    ['More photos at example.com', ''],
    ['https://example.com', ''],
    [null, ''],
  ])('takes links and promotion out of %j', (description, tidy) => {
    expect(tidyDescription(description)).toBe(tidy);
  });

  it.each([
    'Mother apparently not available, this one of two was crossing a road in a park.',
    'A cup of coffee on a table in St. Ives',
    'A well-known street: 5th Avenue (New York)',
    '夕焼けの海',
  ])('leaves %j as it is', (description) => {
    expect(tidyDescription(description)).toBe(description);
  });
});
