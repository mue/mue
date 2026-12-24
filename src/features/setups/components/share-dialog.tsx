import { Field } from '@mue/ui/field';
import { popStyles } from '@mue/ui/motion';
import { encodeSetup, shareUrl } from '@mue/widget-kit/link';
import {
  cleanStyles,
  createSetup,
  findContent,
  type SetupContent,
  type SetupState,
  type StateWidget,
} from '@mue/widget-kit/setup';
import { cn } from 'cn';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { field, fieldLabel, smallModal, subtitleStyle } from '@/components/classes';
import { Text } from '@/components/settings/controls/text';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useLanguage, useT } from '@/lib/i18n';
import { settingsStore, type Settings } from '@/lib/settings';

import { findRecipePack } from '@/features/custom/api/packs';
import { getLibrary, isPackEnabled, packId } from '@/features/marketplace/library';
import { followersOf } from '@/features/quote/api/links';
import { setupDefinitions } from '@/features/setups/api/definitions';
import { describeContent } from '@/features/setups/api/describe';
import { pickLook } from '@/features/setups/api/look';
import { setupState } from '@/features/setups/api/state';
import { shareErrorKey } from '@/features/setups/components/link-dialog';
import { SetupPreview } from '@/features/setups/components/setup-preview';
import { postEvent } from '@/features/stats/api/stats';
import { WIDGETS, type WidgetType } from '@/features/widgets/definitions';
import { useWidgetNames } from '@/features/widgets/widget-types';

const COPIED_DURATION = 2500;
const CUSTOM_CSS = 'custom-css';
const LOOK_ONLY = 'look-only';

function packsInUse({ background, quote }: Settings) {
  const types = [
    ...(background.enabled && background.type === 'photo_pack' ? ['photos'] : []),
    ...(quote.enabled && quote.type === 'quote_pack' ? ['quotes'] : []),
  ];

  return getLibrary()
    .installed.filter((pack) => {
      const shareable = pack.id && !pack.sideload && !pack.requires_api_key;

      return shareable && types.includes(pack.type) && isPackEnabled(pack);
    })
    .map(packId);
}

const isPhotoPack = (id: string) => {
  return getLibrary().installed.some((pack) => packId(pack) === id && pack.type === 'photos');
};

const isOwnRecipe = ({ type, settings }: StateWidget) => {
  const pack = type === 'custom' ? findRecipePack(settings.recipe) : undefined;

  return type === 'custom' && (!pack?.id || pack.sideload === true);
};

function withoutOwnRecipes(state: SetupState) {
  const members = state.widgets.flatMap((widget) => [widget, ...(widget.items ?? [])]);

  const widgets = state.widgets
    .filter((widget) => !isOwnRecipe(widget))
    .map((widget) => ({ ...widget, items: widget.items?.filter((item) => !isOwnRecipe(item)) }));

  return { state: { ...state, widgets }, kept: members.filter(isOwnRecipe).map(({ id }) => id) };
}

type Offer = { widget: string; ids: string[]; summary: string };

function offersOf(found: SetupContent[], language: string): Offer[] {
  const byWidget = Map.groupBy(found, ({ widget }) => widget);

  return [...byWidget].flatMap(([widget, contents]) => {
    const summary = contents
      .filter(({ type, path }) => !(path in (WIDGETS[type as WidgetType].choices ?? {})))
      .flatMap(({ value }) => describeContent(value, language))
      .join(', ');

    return summary ? [{ widget, ids: contents.map(({ id }) => id), summary }] : [];
  });
}

export function ShareDialog({ widget, onClose }: { widget?: string; onClose: () => void }) {
  const t = useT();
  const language = useLanguage();
  const nameOf = useWidgetNames();

  const [settings] = useState(() => settingsStore.getState());
  const [all] = useState(() => setupState(settings, packsInUse(settings)));
  const { state, kept } = withoutOwnRecipes(all);
  const [ticked, setTicked] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const followers = widget ? followersOf(settings, widget).map(({ id }) => id) : [];

  const lookOnly = ticked.includes(LOOK_ONLY);
  const packs = lookOnly ? state.packs?.filter(isPhotoPack) : state.packs;

  const ownParts = widget
    ? { look: false, packs: false, places: false, widgets: [widget, ...followers] }
    : undefined;

  const include = lookOnly ? { widgets: [], places: false } : ownParts;

  const offers = offersOf(findContent(state, setupDefinitions, include), language);

  const own = widget ? null : cleanStyles(settings.app.customCss);
  const styles = own && ticked.includes(CUSTOM_CSS) ? own.styles : '';
  const look = { ...state.look, styles: [settings.app.styles, styles].filter(Boolean).join('\n') };

  const setup = createSetup(
    { ...state, packs, look, name: name.trim() || undefined },
    setupDefinitions,
    {
      ...include,
      content: offers.filter((offer) => ticked.includes(offer.widget)).flatMap(({ ids }) => ids),
    },
  );

  const nothing = widget !== undefined && !setup.widgets;

  let link = '';
  let error = failed ? t('setups.share.copy_failed') : null;

  try {
    link = nothing ? '' : shareUrl(encodeSetup(setup));
  } catch (problem) {
    error = t(shareErrorKey(problem));
  }

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timer = setTimeout(() => setCopied(false), COPIED_DURATION);

    return () => clearTimeout(timer);
  }, [copied]);

  const toggle = (id: string) => {
    setCopied(false);
    setTicked((current) => {
      return current.includes(id) ? current.filter((other) => other !== id) : [...current, id];
    });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setFailed(false);
      setCopied(true);
      postEvent('marketplace', 'Setup shared');
    } catch {
      setFailed(true);
      input.current?.select();
    }
  };

  const nameLabel = t('setups.share.name');

  return (
    <div className={cn(smallModal, 'max-h-[90dvh] w-[440px] overflow-y-auto')}>
      <ModalHeader
        title={t(widget ? 'setups.share.widget' : 'setups.share.setup')}
        onClose={onClose}
      />

      <SetupPreview
        setup={setup}
        look={pickLook(settings)}
        label={t('setups.share.preview')}
        className="shrink-0"
      />

      {!nothing && (
        <span className={subtitleStyle}>
          {t(
            !offers.length
              ? 'setups.share.nothing_written'
              : widget
                ? 'setups.share.widget_description'
                : 'setups.share.description',
          )}
        </span>
      )}

      {kept.length > 0 && (
        <span className="text-[13px] text-muted-foreground">
          {t('setups.share.own_recipes', { names: kept.map(nameOf).join(', ') })}
        </span>
      )}

      {(offers.length > 0 || own?.styles) && (
        <fieldset className="m-0 flex min-w-0 flex-col gap-0.5 border-0 p-0">
          <legend className={cn(fieldLabel, 'mb-1.5 p-0')}>{t('setups.share.include')}</legend>

          {[
            ...offers.map((offer) => ({ ...offer, title: nameOf(offer.widget) })),
            ...(own?.styles
              ? [
                  {
                    widget: CUSTOM_CSS,
                    title: t('settings.advanced.custom_css.title'),
                    summary: t(
                      own.dropped.length ? 'setups.share.css_partly' : 'setups.share.css_whole',
                    ),
                  },
                ]
              : []),
          ].map(({ widget: id, title, summary }) => (
            <label
              key={id}
              className="-mx-2 flex cursor-pointer items-start gap-3 rounded-[8px] px-2 py-1.5 text-[14px] hover:bg-secondary"
            >
              <input
                type="checkbox"
                checked={ticked.includes(id)}
                onChange={() => toggle(id)}
                className="mt-0.5 size-4 shrink-0 accent-brand"
              />

              <span className="min-w-0">
                <span className="block">{title}</span>
                <span className="line-clamp-2 text-[13px] text-muted-foreground wrap-anywhere">
                  {summary}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {!widget && (
        <label className="flex cursor-pointer items-center gap-3 text-[14px]">
          <input
            type="checkbox"
            checked={ticked.includes(LOOK_ONLY)}
            onChange={() => toggle(LOOK_ONLY)}
            className="size-4 shrink-0 accent-brand"
          />
          {t('setups.share.look_only')}
        </label>
      )}

      {!widget && (
        <Field label={nameLabel} hint={t('setups.share.name_hint')}>
          <Text
            label={nameLabel}
            fullWidth
            onChange={(value) => {
              setName(value);
              setCopied(false);
            }}
          />
        </Field>
      )}

      <div className="flex gap-2">
        <input
          ref={input}
          type="text"
          readOnly
          value={link}
          aria-label={t('setups.share.link')}
          onFocus={(event) => event.target.select()}
          className={cn(field, 'min-w-0 flex-1 truncate text-muted-foreground')}
        />

        <Button
          type="primary"
          disabled={!link}
          onClick={copy}
          icon={copied ? <CheckIcon className={popStyles} /> : <CopyIcon />}
          label={t(copied ? 'setups.share.copied' : 'setups.share.copy')}
        />
      </div>

      <span role="status" className="sr-only">
        {copied && t('setups.share.copied')}
      </span>

      {error && (
        <span role="alert" className="text-[13px] text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}
