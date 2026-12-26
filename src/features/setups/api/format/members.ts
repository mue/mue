import type { GroupMember, Place, Setup, SetupWidget } from '@mue/widget-kit/setup';

export type Part = { widget: GroupMember; place?: Place; group?: GroupMember };

export const partsOf = (widgets: SetupWidget[]): Part[] => {
  return widgets.flatMap((widget) => [
    { widget, place: widget.place ?? 'center' },
    ...(widget.items ?? []).map((item) => ({ widget: item, group: widget })),
  ]);
};

export const membersOf = (widgets: Setup['widgets'] = []) => {
  return partsOf(widgets).map(({ widget }) => widget);
};
