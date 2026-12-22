import { useState, type ComponentType, type ReactNode } from 'react';
import { MdArrowBackIosNew, MdArrowForwardIos, MdOutlinePreview } from 'react-icons/md';
import addFiles from 'assets/icons/undraw_add_files_modified.svg';
import aroundTheWorld from 'assets/icons/undraw_around_the_world_modified.svg';
import celebration from 'assets/icons/undraw_celebration.svg';
import darkMode from 'assets/icons/undraw_dark_mode.svg';
import makingArt from 'assets/icons/undraw_making_art.svg';
import privateData from 'assets/icons/undraw_private_data_modified.svg';
import upgrade from 'assets/icons/undraw_upgrade_modified.svg';
import { cn } from 'cn';
import { Button as LegacyButton } from 'components/Elements';
import { useT } from 'contexts';
import { ChooseLanguage } from './steps/ChooseLanguage';
import { Final } from './steps/Final';
import { ImportSettings, type ImportedSetting } from './steps/ImportSettings';
import { Intro } from './steps/Intro';
import { PrivacyOptions } from './steps/PrivacyOptions';
import { StyleSelection } from './steps/StyleSelection';
import { ThemeSelection } from './steps/ThemeSelection';
import './welcome.scss';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  iconPlacement?: string;
}>;

const images = [
  [celebration, 'celebration'],
  [aroundTheWorld, 'around_the_world'],
  [addFiles, 'add_files'],
  [darkMode, 'dark_mode'],
  [makingArt, 'making_art'],
  [privateData, 'private_data'],
  [upgrade, 'upgrade'],
] as const;
const last = images.length - 1;

type Props = { modalClose: () => void; modalSkip: () => void };

export function Welcome({ modalClose, modalSkip }: Props) {
  const t = useT();
  const [step, setStep] = useState(() =>
    Math.min(Number(localStorage.getItem('welcomeTab')) || 0, last),
  );
  const [imported, setImported] = useState<ImportedSetting[]>([]);

  const goTo = (next: number) => {
    setStep(next);
    localStorage.setItem('bgtransition', 'true');
    localStorage.removeItem('welcomeTab');
  };

  const steps = [
    <Intro key="intro" />,
    <ChooseLanguage key="language" />,
    <ImportSettings
      key="import"
      onImport={(settings) => {
        setImported(settings);
        goTo(last);
      }}
    />,
    <ThemeSelection key="theme" />,
    <StyleSelection key="style" />,
    <PrivacyOptions key="privacy" />,
    <Final key="final" goTo={goTo} imported={imported} />,
  ];
  const [image, alt] = images[step]!;

  return (
    <div className="welcomeContent grid h-[80vh] w-[clamp(60vw,1200px,90vw)] grid-cols-2 grid-rows-1 gap-0 bg-background">
      <section className="flex items-center justify-center bg-modal">
        <img
          className="h-auto w-[350px]"
          alt={t(`common.alt_text.welcome.${alt}`)}
          draggable={false}
          src={image}
        />
        <div className="fixed bottom-[50px] inline overflow-hidden text-center text-[18px] whitespace-nowrap">
          {images.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goTo(index)}
              aria-current={index === step ? 'step' : undefined}
              className={cn(
                'm-[5px] inline-block cursor-pointer rounded-[10px_10px_0_0] border-0 border-b-2 border-solid border-[grey] bg-transparent px-5 py-2.5 text-inherit transition-all duration-200 ease-in-out [font:inherit] hover:rounded-[10px] hover:border-[#dd4038] hover:bg-[#dd4038]',
                index === step && 'rounded-[10px] border-[#d21a11] bg-[#d21a11]',
              )}
            >
              <span>{index + 1}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="flex flex-col justify-between overflow-y-auto">
        {steps[step]}
        <div className="sticky bottom-0 z-999 flex justify-end gap-5 p-[25px] backdrop-blur-[2px]">
          {step === 0 ? (
            <Button
              type="settings"
              onClick={modalSkip}
              icon={<MdOutlinePreview />}
              label={t('modals.welcome.buttons.preview')}
            />
          ) : (
            <Button
              type="settings"
              onClick={() => goTo(step - 1)}
              icon={<MdArrowBackIosNew />}
              label={t('modals.welcome.buttons.previous')}
            />
          )}
          <Button
            type="settings"
            onClick={() => (step === last ? modalClose() : goTo(step + 1))}
            icon={<MdArrowForwardIos />}
            label={t(`modals.welcome.buttons.${step === last ? 'finish' : 'next'}`)}
            iconPlacement="right"
          />
        </div>
      </section>
    </div>
  );
}

export default Welcome;
