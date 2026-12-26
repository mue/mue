import { getSetting, settingsStore } from '@/lib/settings';

import { positionOf, type Rect } from '@/features/widgets/api/geometry/anchors';
import { nearestClear, pushAway, type Pushed } from '@/features/widgets/api/geometry/overlap';
import { placeAll } from '@/features/widgets/api/items/change';
import { findWidget, isShown } from '@/features/widgets/api/items/read';
import { isPair, pairOf, siblingIn } from '@/features/widgets/api/pairs';
import { measureWidget, screenSize, widgetElement } from '@/features/widgets/editor/measure';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';
import { CONTROL_IDS, isControl, type Position } from '@/features/widgets/settings';

type Body = Pushed & { fixed: boolean; group: boolean };

export function measureBodies(moving?: string): Body[] {
  const state = settingsStore.getState();
  const shown = state.widgets.items.filter((item) => isShown(state, item));
  const groups = new Set(shown.filter(({ type }) => type === 'group').map(({ id }) => id));

  const outside = shown
    .filter(({ position, column }) => position || !groups.has(column ?? ''))
    .map((item) => {
      const pair = isPair(state.widgets.items, item);
      const sibling = pair && moving ? siblingIn(state.widgets.items, item, moving) : undefined;

      return pair && sibling && pairOf(state.widgets.items, moving!) === item
        ? { id: sibling.id, fixed: true, group: false }
        : { id: item.id, fixed: item.position === null, group: item.type === 'group' && !pair };
    });

  const controls = CONTROL_IDS.map((id) => ({ id, fixed: false, group: false }));

  return [...outside, ...controls].flatMap((body) => {
    const rect = measureWidget(body.id);

    return rect?.width && rect.height ? [{ ...body, rect }] : [];
  });
}

const positionFor = (id: string) => {
  return isControl(id) ? getSetting('widgets.controls')[id] : findWidget(id)?.position;
};

function save(moved: Pushed[]) {
  const positions: Record<string, Position> = {};

  for (const { id, rect } of moved) {
    positions[id] = positionOf(rect, screenSize(), positionFor(id)?.anchor);
  }

  placeAll(positions);
}

export function settle(id: string) {
  requestAnimationFrame(() => {
    if (!getSetting('widgets.push')) {
      return;
    }

    const bodies = measureBodies();
    const fixed = bodies.filter((body) => body.fixed).map(({ rect }) => rect);
    const mover = bodies.find((body) => body.id === id && !body.fixed);
    const others = bodies.filter((body) => body !== mover && !body.fixed);

    const { rect, pushed } = pushAway(mover?.rect ?? null, fixed, others, screenSize());

    widgetUndo.amend(() => {
      save(mover && rect && rect !== mover.rect ? [...pushed, { id, rect }] : pushed);
    });
  });
}

export function findSpace(id: string, always = false, tries = 60) {
  requestAnimationFrame(() => {
    const bodies = measureBodies();
    const body = bodies.find((other) => other.id === id);

    if (!body && tries > 0) {
      findSpace(id, always, tries - 1);
      return;
    }

    if (!body || body.fixed || !(always || getSetting('widgets.push'))) {
      return;
    }

    const others = bodies.filter((other) => other !== body).map(({ rect }) => rect);
    const rect = nearestClear(body.rect, others, screenSize());

    if (rect !== body.rect) {
      widgetUndo.amend(() => save([{ id, rect }]));
    }
  });
}

export function startPush(id: string, ignoreGroups = false) {
  const solid = (body: Body) => body.id !== id && !(ignoreGroups && body.group);
  const others = measureBodies(id).filter((body) => solid(body) && !body.fixed);

  let pushed: Pushed[] = [];
  let ended = false;

  const show = (next: Pushed[]) => {
    pushed = next;

    for (const body of others) {
      const style = widgetElement(body.id)?.style;
      const rect = next.find((other) => other.id === body.id)?.rect ?? body.rect;

      style?.setProperty('transition', 'translate 150ms ease-out');
      style?.setProperty('--drag-x', `${rect.x - body.rect.x}px`);
      style?.setProperty('--drag-y', `${rect.y - body.rect.y}px`);
    }
  };

  return {
    preview(mover: Rect | null) {
      if (ended || !getSetting('widgets.push')) {
        return mover;
      }

      const fixed = measureBodies(id).filter((body) => {
        return body.fixed && (solid(body) || (!mover && body.id === id));
      });

      const result = pushAway(
        mover,
        fixed.map(({ rect }) => rect),
        others,
        screenSize(),
      );

      show(result.pushed);
      return result.rect;
    },
    clear: () => show([]),
    end(keep: boolean) {
      ended = true;

      for (const body of others) {
        const style = widgetElement(body.id)?.style;

        for (const property of ['transition', '--drag-x', '--drag-y']) {
          style?.removeProperty(property);
        }
      }

      if (keep) {
        save(pushed);
      }
    },
  };
}
