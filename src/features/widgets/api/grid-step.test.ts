import { describe, expect, it } from 'vitest';

import { stepInGrid, type Step } from '@/features/widgets/api/grid-step';

const box = (column: number, row: number, width = 80) => ({
  x: column * 80,
  y: row * 60,
  width,
  height: 56,
});

const grid = [box(0, 0), box(1, 0), box(2, 0), box(0, 1), box(1, 1), box(0, 3, 240)];

const walk = (from: number, ...steps: Step[]) => {
  return steps.map((step) => stepInGrid(grid, from, step));
};

describe('moving through a grid', () => {
  it('goes to what is next to it, and stops at the edges', () => {
    expect(walk(1, 'left', 'right', 'up', 'down')).toEqual([0, 2, null, 4]);
    expect(walk(0, 'left')).toEqual([null]);
    expect(walk(2, 'right')).toEqual([null]);
  });

  it('goes to the nearest one when a row is shorter, or wider', () => {
    expect(walk(2, 'down')).toEqual([4]);
    expect(walk(3, 'down')).toEqual([5]);
    expect(walk(5, 'up', 'down')).toEqual([4, null]);
  });

  it('has nowhere to go from nothing', () => {
    expect(stepInGrid(grid, -1, 'down')).toBeNull();
  });
});
