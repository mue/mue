import type { GroupMember } from '@mue/widget-kit/setup';
import { cn } from 'cn';
import { type CSSProperties, useState } from 'react';

import { useT } from '@/lib/i18n';
import type { Settings } from '@/lib/settings';

import { findRecipePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import { NamedIcon } from '@/features/custom/components/recipe-icon';
import { SampleWidget } from '@/features/custom/components/sample-widget';
import { packId } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { fontStack } from '@/features/settings/api/look/fonts';
import { completeSettings, typeOf } from '@/features/setups/api/read/clean';
import { usePictureFont } from '@/features/setups/hooks/use-picture-font';
import { boxPadding, widgetVars } from '@/features/widgets/appearance';
import { Sample } from '@/features/widgets/gallery/entries/widget-picture';
import { WidgetGroup } from '@/features/widgets/group/widget-group';
import { WIDGETS } from '@/features/widgets/registry/registry';
import { VIEWS } from '@/features/widgets/registry/views';

type Props = {
  widget: GroupMember & { items?: GroupMember[] };
  packs: MarketplaceItem[];
  authors: boolean;
  opened?: boolean;
  size?: number;
};

type Font = Settings['app']['widgetFont'];

export const fontRule = (font: Font | undefined, selector: string) => {
  return font?.family
    ? `${selector} { font-family: ${fontStack(font.family)} !important; font-weight: ${font.weight || 'inherit'}; }`
    : '';
};

function Contents({ widget, packs, authors, opened, size }: Props) {
  const type = typeOf(widget);

  if (type === 'group') {
    return (
      <WidgetGroup position={null} empty={false}>
        {(widget.items ?? []).map((item, index) => (
          <PictureWidget
            key={index}
            widget={item}
            packs={packs}
            authors={authors}
            opened={opened}
            size={size}
          />
        ))}
      </WidgetGroup>
    );
  }

  if (type === 'custom') {
    const id = String(widget.settings?.recipe ?? '');
    const pack = packs.find((item) => packId(item) === id) ?? findRecipePack(id);
    const recipe = recipeOf(pack);

    if (!pack || !recipe) {
      return null;
    }

    if (recipe.data) {
      return (
        <span className="glass grid size-16 place-items-center text-[30px]">
          <NamedIcon name={pack.icon} />
        </span>
      );
    }

    return <SampleWidget recipe={recipe} title={packTitle(pack)} />;
  }

  const Component = VIEWS[type].component;

  return Component && <Component preview />;
}

export function PictureWidget({ widget, packs, authors, opened = false, size }: Props) {
  const t = useT();
  const [id] = useState(() => crypto.randomUUID());

  const type = typeOf(widget);
  const { boxed = false, sample } = WIDGETS[type];
  const sharing: Record<string, string> = WIDGETS[type].sharing;

  const settings = {
    ...completeSettings(widget),
    ...Object.fromEntries(
      Object.entries(sample?.(t) ?? {}).filter(([key]) => {
        return sharing[key] !== 'look' && !(key in (widget.settings ?? {}));
      }),
    ),
  };

  const quotes = (settings as Partial<Settings['quote']>).custom;

  if (type === 'quote' && quotes && (authors || widget.settings?.authorDetails === false)) {
    Object.assign(settings, { custom: quotes.map((quote) => ({ ...quote, author: '' })) });
  }

  if (opened && 'show' in settings && settings.show === 'button') {
    Object.assign(settings, { show: 'page' });
  }

  const { surface, colour, font } = settings as Partial<Settings['time']>;
  const inBox = typeof boxed === 'function' ? boxed(settings) : boxed;
  const box = inBox && surface?.custom && surface.background !== 'none';

  usePictureFont(font?.family);

  return (
    <div
      data-piece={id}
      data-sized={widget.width ? true : undefined}
      className={cn(
        'flex flex-col',
        widget.width ? 'items-stretch' : 'items-center',
        box && 'glass box-border',
      )}
      style={
        {
          ...widgetVars({ colour, surface }),
          ...(box && { padding: boxPadding(surface) }),
          width: widget.width,
          height: widget.height,
        } as CSSProperties
      }
    >
      <style>{fontRule(font, `[data-piece='${id}'] *`)}</style>

      <Sample type={type} settings={settings} size={size}>
        <Contents widget={widget} packs={packs} authors={authors} opened={opened} size={size} />
      </Sample>
    </div>
  );
}
