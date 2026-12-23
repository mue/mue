import { useEffect, useState, type Ref } from 'react';
import { useNavigate } from 'react-router';
import { cn } from 'cn';
import { useT } from '@/lib/i18n/translation-context';
import { useSetting } from '@/lib/settings';
import { getAllBackgrounds } from '@/features/background/api/custom-background-db';
import type { PhotoInfo } from '@/features/background/api/transition';
import PhotoInformation from '@/features/background/components/photo-information';

type Props = {
  ref: Ref<HTMLDivElement>;
  hidden: boolean;
  photoInfo?: PhotoInfo;
  currentAPI?: string;
  url?: string;
};

export function BackgroundImage({ ref, hidden, photoInfo, currentAPI, url }: Props) {
  const t = useT();
  const navigate = useNavigate();
  const custom = useSetting('backgroundType') === 'custom';
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    if (!custom) return setEmpty(false);
    let current = true;
    getAllBackgrounds()
      .then((backgrounds: unknown[] | null) => current && setEmpty(!backgrounds?.length))
      .catch((error: unknown) => {
        console.error('Failed to load custom backgrounds:', error);
        if (current) setEmpty(true);
      });
    return () => {
      current = false;
    };
  }, [custom]);

  return (
    <>
      <div
        id="backgroundImage"
        ref={ref}
        className={cn(
          'relative -z-2 h-screen bg-cover! bg-fixed! bg-center! bg-no-repeat! [zoom:100%]!',
          hidden && 'hidden!',
        )}
      />
      {empty && (
        <div className="absolute bottom-5 left-5 z-1 rounded-[10px] bg-black/60 px-[30px] py-5 text-white">
          <h2 className="m-0 mb-2.5 text-[20px]">
            {t('widgets.background.no_images_title') || 'No Custom Images'}
          </h2>
          <p className="m-0 mb-[15px] text-[14px] opacity-90">
            {t('widgets.background.no_images_description') ||
              'Please add custom images in the Background settings'}
          </p>
          <button
            className="cursor-pointer rounded-[5px] border border-white/30 bg-white/20 px-5 py-2.5 text-[14px] font-medium text-white transition-all duration-200 hover:bg-white/30"
            onClick={() => navigate('/settings/background/source')}
          >
            {t('widgets.background.add_images_button') || 'Add Images'}
          </button>
        </div>
      )}
      {photoInfo?.credit && !hidden && (
        <PhotoInformation info={photoInfo} api={currentAPI} url={url} />
      )}
    </>
  );
}
