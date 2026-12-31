import { Field } from '@mue/ui/field';
import { encodeSetup, LINK_LIMITS, pictureCode, shareUrl } from '@mue/widget-kit/link';
import { cleanStyles, createSetup, findContent } from '@mue/widget-kit/setup';
import { cn } from 'cn';
import { useState } from 'react';

import { fieldLabel, smallModal } from '@/components/classes';
import { Text } from '@/components/settings/controls/text';
import { ModalHeader } from '@/components/ui/modal-header';
import { useLanguage, useT } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';

import { followersOf } from '@/features/quote/api/links';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { pickLook } from '@/features/setups/api/format/look';
import {
  isPhotoPack,
  offersOf,
  packsInUse,
  withoutBlanks,
  withoutOwnRecipes,
} from '@/features/setups/api/share/choices';
import { setupState } from '@/features/setups/api/share/setup-state';
import { shareErrorKey } from '@/features/setups/components/link-dialog';
import { PagePicture } from '@/features/setups/components/page-picture';
import { ShareChoice } from '@/features/setups/components/share-choice';
import { ShareLink } from '@/features/setups/components/share-link';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';

const CUSTOM_CSS = 'custom-css';
const LOOK_ONLY = 'look-only';

export function ShareDialog({ widget, onClose }: { widget?: string; onClose: () => void }) {
  const t = useT();
  const language = useLanguage();
  const nameOf = useWidgetNames();

  const [settings] = useState(() => settingsStore.getState());
  const [all] = useState(() => setupState(settings, packsInUse(settings)));
  const [ticked, setTicked] = useState<string[]>([]);
  const [name, setName] = useState('');

  const { state, kept } = withoutOwnRecipes(widget ? all : withoutBlanks(all));
  const followers = widget ? followersOf(settings, widget).map(({ id }) => id) : [];

  const lookOnly = ticked.includes(LOOK_ONLY);
  const packs = lookOnly ? state.packs?.filter(isPhotoPack) : state.packs;

  const ownParts = widget
    ? { look: false, packs: false, places: false, widgets: [widget, ...followers] }
    : undefined;

  const include = lookOnly ? { widgets: [], places: false } : ownParts;
  const offers = offersOf(findContent(state, setupDefinitions, ownParts), language);

  const own = widget ? null : cleanStyles(settings.app.customCss);
  const styles = own && ticked.includes(CUSTOM_CSS) ? own.styles : '';
  const look = { ...state.look, styles: [settings.app.styles, styles].filter(Boolean).join('\n') };

  const setup = createSetup(
    { ...state, packs, look, name: name.trim() || undefined },
    setupDefinitions,
    {
      ...include,
      content: offers
        .filter(({ widget: id }) => ticked.includes(id) && !lookOnly)
        .flatMap(({ ids }) => ids),
    },
  );

  const nothing = widget !== undefined && !setup.widgets;
  const personal = ticked.some((id) => id !== LOOK_ONLY);

  let link = '';
  let error: string | null = null;

  try {
    const code = nothing ? '' : encodeSetup(setup);
    const open = !personal && code.length <= LINK_LIMITS.picture;

    link = nothing ? '' : shareUrl(code, open ? code : pictureCode(setup));
  } catch (problem) {
    error = t(shareErrorKey(problem));
  }

  const toggle = (id: string) => {
    setTicked((current) => {
      return current.includes(id) ? current.filter((other) => other !== id) : [...current, id];
    });
  };

  const nameLabel = t('setups.share.name');

  return (
    <div className={cn(smallModal, 'w-[440px]')}>
      <ModalHeader
        title={t(widget ? 'setups.share.widget' : 'setups.share.setup')}
        onClose={onClose}
      />

      {widget ? (
        <PagePicture
          closeUp
          setup={setup}
          look={pickLook(settings)}
          label={t('setups.share.preview')}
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
        <ShareChoice
          title={t('setups.share.look_only')}
          checked={lookOnly}
          onChange={() => toggle(LOOK_ONLY)}
        />
      )}

      {(offers.length > 0 || own?.styles) && (
        <fieldset className="m-0 flex min-w-0 flex-col gap-0.5 border-0 p-0">
          <legend className={cn(fieldLabel, 'mb-1.5 p-0')}>{t('setups.share.include')}</legend>

          {offers.map(({ widget: id, summary }) => (
            <ShareChoice
              key={id}
              title={nameOf(id)}
              summary={summary}
              checked={ticked.includes(id) && !lookOnly}
              disabled={lookOnly}
              onChange={() => toggle(id)}
            />
          ))}

          {own?.styles && (
            <ShareChoice
              title={t('settings.advanced.custom_css.title')}
              summary={own.dropped.length ? t('setups.share.css_partly') : ''}
              checked={ticked.includes(CUSTOM_CSS)}
              onChange={() => toggle(CUSTOM_CSS)}
            />
          )}
        </fieldset>
      )}

      {!widget && (
        <Field label={nameLabel}>
          <Text
            label={nameLabel}
            placeholder={t('quicklinks.widget.name_placeholder')}
            fullWidth
            onChange={setName}
          />
        </Field>
      )}

      <ShareLink link={link} error={error} />
    </div>
  );
}
