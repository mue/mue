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

import { field, fieldLabel, smallModal } from '@/components/classes';
import { Text } from '@/components/settings/controls/text';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ModalHeader } from '@/components/ui/modal-header';
import { useLanguage, useT } from '@/lib/i18n';
import { settingsStore, type Settings } from '@/lib/settings';

import { findRecipePack } from '@/features/custom/api/packs';
import { getLibrary, isPackEnabled, packId } from '@/features/marketplace/library';
import { followersOf } from '@/features/quote/api/links';
import { describeContent } from '@/features/setups/api/describe/contents';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { pickLook } from '@/features/setups/api/format/look';
import { setupState } from '@/features/setups/api/share/setup-state';
import { shareErrorKey } from '@/features/setups/components/link-dialog';
import { PagePicture } from '@/features/setups/components/page-picture';
import { SetupPreview } from '@/features/setups/components/setup-preview';
import { postEvent } from '@/features/stats/api/stats';
import { WIDGETS, type WidgetType } from '@/features/widgets/registry/registry';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';

const COPIED_DURATION = 2500;
const CUSTOM_CSS = 'custom-css';
const LOOK_ONLY = 'look-only';

const choice = '-mx-2 flex gap-3 rounded-[8px] px-2 py-1.5 text-[14px]';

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

const isBlank = ({ type, settings }: StateWidget) => {
  return type === 'message' && WIDGETS.message.startsEmpty?.(settings) === true;
};

function withoutBlanks(state: SetupState): SetupState {
  const widgets = state.widgets
    .filter((widget) => !isBlank(widget))
    .map((widget) => ({ ...widget, items: widget.items?.filter((item) => !isBlank(item)) }));

  return { ...state, widgets };
}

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
  const { state, kept } = withoutOwnRecipes(widget ? all : withoutBlanks(all));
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

  const offers = offersOf(findContent(state, setupDefinitions, ownParts), language);

  const leftOut = (id: string) => lookOnly && id !== CUSTOM_CSS;

  const own = widget ? null : cleanStyles(settings.app.customCss);
  const styles = own && ticked.includes(CUSTOM_CSS) ? own.styles : '';
  const look = { ...state.look, styles: [settings.app.styles, styles].filter(Boolean).join('\n') };

  const setup = createSetup(
    { ...state, packs, look, name: name.trim() || undefined },
    setupDefinitions,
    {
      ...include,
      content: offers
        .filter(({ widget: id }) => ticked.includes(id) && !leftOut(id))
        .flatMap(({ ids }) => ids),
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
    <div className={cn(smallModal, 'w-[440px]')}>
      <ModalHeader
        title={t(widget ? 'setups.share.widget' : 'setups.share.setup')}
        onClose={onClose}
      />

      {widget ? (
        <SetupPreview
          setup={setup}
          look={pickLook(settings)}
          label={t('setups.share.preview')}
          className="shrink-0"
        />
      ) : (
        <PagePicture
          ownScreen
          setup={setup}
          look={pickLook(settings)}
          label={t('setups.share.preview')}
        />
      )}

      {kept.length > 0 && (
        <span className="text-[13px] text-muted-foreground">
          {t('setups.share.own_recipes', { names: kept.map(nameOf).join(', ') })}
        </span>
      )}

      {!widget && (
        <label className={cn(choice, 'cursor-pointer items-center hover:bg-secondary')}>
          <Checkbox checked={lookOnly} onChange={() => toggle(LOOK_ONLY)} />
          {t('setups.share.look_only')}
        </label>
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
                    summary: own.dropped.length ? t('setups.share.css_partly') : '',
                  },
                ]
              : []),
          ].map(({ widget: id, title, summary }) => (
            <label
              key={id}
              className={cn(
                choice,
                'items-start transition-opacity duration-150 motion-reduce:transition-none',
                leftOut(id) ? 'opacity-50' : 'cursor-pointer hover:bg-secondary',
              )}
            >
              <Checkbox
                checked={ticked.includes(id) && !leftOut(id)}
                disabled={leftOut(id)}
                onChange={() => toggle(id)}
                className="mt-px"
              />

              <span className="min-w-0">
                <span className="block">{title}</span>
                {summary && (
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {summary}
                  </span>
                )}
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {!widget && (
        <Field label={nameLabel}>
          <Text
            label={nameLabel}
            placeholder={t('quicklinks.widget.name_placeholder')}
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
