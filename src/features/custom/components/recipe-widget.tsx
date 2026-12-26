import { withoutHeading, type Recipe, type SavedEntries } from '@mue/widget-kit/recipe';
import { WidgetView, type WidgetImageProps } from '@mue/widget-kit/view';
import { cn } from 'cn';
import { ImageOffIcon } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useWidgetScope } from '@/lib/settings';

import { useRecipe } from '@/features/custom/api/use-recipe';
import type { CustomCard } from '@/features/custom/settings';
import { customState, rememberHeight, takeAdded } from '@/features/custom/state';
import { WidgetCard } from '@/features/widgets/components/card/widget-card';
import { findSpace } from '@/features/widgets/editor/moving/push';
import { editorPath } from '@/features/widgets/editor/route';

const SMALLEST = 72;

type MessageProps = { text: string; action?: { label: string; run: () => void }; plain?: boolean };

export function Message({ text, action, plain }: MessageProps) {
  return (
    <div
      className={cn('flex flex-col items-center gap-3 text-center', !plain && 'text-glass-muted')}
    >
      {text}

      {action && (
        <button
          type="button"
          onClick={action.run}
          className={cn(
            'cursor-pointer rounded-(--radius-control) border-0 px-3 py-1.5 text-[13px] font-medium [font-family:inherit] focus-visible:ring-2 focus-visible:ring-current',
            plain
              ? 'bg-black/40 text-white hover:bg-black/60'
              : 'bg-glass-foreground/10 text-glass-foreground hover:bg-glass-foreground/20',
          )}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

export function NoPicture({ alt, className }: WidgetImageProps) {
  return (
    <span role="img" aria-label={alt} className={cn(className, 'grid place-items-center')}>
      <ImageOffIcon aria-hidden className="size-6 opacity-60" />
    </span>
  );
}

type SurfaceProps = {
  plain: boolean;
  title: string;
  zoom: number;
  children: ReactNode;
};

export function Surface({ plain, title, zoom, children }: SurfaceProps) {
  if (plain) {
    return (
      <section
        aria-label={title}
        style={{ zoom: zoom / 100 }}
        className="custom page-fade w-[300px] max-w-full text-start text-[14px] font-medium [--widget-accent:currentColor] [--widget-tint:rgb(0_0_0/45%)] in-data-sized:w-full"
      >
        {children}
      </section>
    );
  }

  return (
    <WidgetCard
      type="custom"
      fallback={title}
      zoom={zoom}
      className="custom [--widget-muted:var(--glass-muted)]"
    >
      <div className="max-h-[60vh] overflow-y-auto px-4 pt-1 pb-4">{children}</div>
    </WidgetCard>
  );
}

type Props = {
  recipe: Recipe;
  title: string;
  options: Record<string, unknown>;
  saved?: SavedEntries;
  onSave?: (saved: SavedEntries) => void;
  card?: CustomCard;
  zoom?: number;
};

export function RecipeWidget({
  recipe,
  title,
  options,
  saved = {},
  onSave,
  card = 'auto',
  zoom = 100,
}: Props) {
  const t = useT();
  const id = useWidgetScope();
  const drawn = useRecipe(recipe, options, saved);

  const content = useRef<HTMLDivElement>(null);
  const { save, view, loading, offline, missing, failed, retry } = drawn;

  const plain = (card === 'auto' ? drawn.card : card) === 'plain';
  const shown = plain ? view : withoutHeading(view, title);
  const height = id ? customState.getState().heights[id] : undefined;
  const settled = view !== null;

  useEffect(() => {
    const element = content.current;

    if (!id || !settled || !element) {
      return;
    }

    if (takeAdded(id)) {
      findSpace(id);
    }

    const observer = new ResizeObserver(() => rememberHeight(id, element.offsetHeight));

    observer.observe(element);
    return () => observer.disconnect();
  }, [id, settled]);

  const labels = missing.map((path) => {
    const [, key] = path.split('.');

    return recipe.options?.find((option) => option.key === key)?.label ?? path;
  });

  const state = () => {
    if (loading) {
      return (
        <div
          role="status"
          aria-label={t('app.loading')}
          style={{ height: height ?? SMALLEST }}
          className="flex animate-pulse flex-col justify-center gap-2.5 motion-reduce:animate-none [&>span]:h-3.5 [&>span]:rounded-[6px] [&>span]:bg-current [&>span]:opacity-15"
        >
          <span className="w-2/5" />
          <span className="w-4/5" />
          <span className="w-3/5" />
        </div>
      );
    }

    if (labels.length > 0) {
      const fields = labels.join(', ');
      const action = id
        ? { label: t('custom.widget.open_settings'), run: () => navigate(editorPath(id)) }
        : undefined;

      return (
        <Message plain={plain} text={t('custom.widget.missing', { fields })} action={action} />
      );
    }

    if (shown) {
      return (
        <WidgetView
          view={shown}
          image={offline ? NoPicture : undefined}
          onSave={onSave && ((key, value) => onSave(save(saved, key, value)))}
        />
      );
    }

    if (offline && recipe.data) {
      return <Message plain={plain} text={t('marketplace.offline.description')} />;
    }

    if (failed) {
      return (
        <Message
          plain={plain}
          text={t('custom.widget.failed', { site: failed })}
          action={{ label: t('news.widget.try_again'), run: retry }}
        />
      );
    }

    return <Message plain={plain} text={t('custom.widget.nothing')} />;
  };

  return (
    <Surface plain={plain} title={title} zoom={zoom}>
      <div ref={content}>{state()}</div>
    </Surface>
  );
}
