import { useEffect, useState } from 'react';

import { useT } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { requestNewBackground } from '@/lib/ui';
import { undoToast } from '@/lib/undo-toast';

import {
  addBackground,
  type CustomBackground,
  deleteBackgrounds,
  getAllBackgrounds,
  updateBackgroundMetadata,
} from '@/features/background/api/own-photos/custom-background-db';
import { describeImage } from '@/features/background/media/files/image-metadata';
import { prepareUpload } from '@/features/background/media/files/prepare-upload';
import { isVideo } from '@/features/background/media/files/video-check';
import { backgroundState, shownBackground } from '@/features/background/state';

const FALLBACK_QUOTA = 50_000_000;

async function describeMissing(list: CustomBackground[]) {
  const missing = list.filter((background) => {
    const { dimensions, file, thumbnail } = background;

    return (!dimensions || (file && !thumbnail)) && !isVideo(background);
  });

  for (const { id, file, url } of missing) {
    try {
      const source = file ?? url;

      if (source) {
        await updateBackgroundMetadata(id!, await describeImage(source));
      }
    } catch (error) {
      console.warn('Could not extract metadata for existing image:', error);
    }
  }

  return missing.length > 0;
}

function show(id: number) {
  backgroundState.setState({ next: id });
  requestNewBackground();
}

export function choosePhoto(id: number) {
  if (id !== shownBackground.getState().data?.id) {
    backgroundState.setState({ favourite: null });
    show(id);
  }
}

export function useOwnPhotos() {
  const t = useT();

  const [photos, setPhotos] = useState<CustomBackground[]>([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [quota, setQuota] = useState(FALLBACK_QUOTA);

  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((estimate) => setQuota(estimate.quota || FALLBACK_QUOTA))
      .catch(() => setQuota(FALLBACK_QUOTA));
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await getAllBackgrounds();

        setPhotos(list);
        setLoading(false);

        if (await describeMissing(list)) {
          setPhotos(await getAllBackgrounds());
        }
      } catch (error) {
        console.error('Error loading backgrounds:', error);
        toast(t('toasts.error'));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [t]);

  const change = async (action: () => Promise<unknown>) => {
    try {
      await action();
      setPhotos(await getAllBackgrounds());
      return true;
    } catch (error) {
      console.error('Error changing backgrounds:', error);
      toast(t('toasts.error'));
      return false;
    }
  };

  const upload = async (files: File[], folder = '') => {
    setProgress({ current: 0, total: files.length });
    const failed: string[] = [];
    let added: number | null = null;
    let list = photos;

    for (const [index, file] of files.entries()) {
      try {
        added = await addBackground(await prepareUpload(file, folder, list, quota));
        list = await getAllBackgrounds();

        setPhotos(list);
        setProgress({ current: index + 1, total: files.length });
      } catch (error) {
        if ((error as Error).message === 'no_storage') {
          toast(t('toasts.no_storage'));
          break;
        }

        failed.push(file.name);
      }
    }

    if (failed.length > 0) {
      toast(t('toasts.images_failed', { names: failed.join(', ') }));
    }

    setProgress(null);

    if (added !== null) {
      show(added);
    }
  };

  const addUrl = async (url: string) => {
    const description = await describeImage(url).catch(() => null);
    const name = decodeURIComponent(new URL(url).pathname.split('/').pop() || '') || url;

    await change(async () => {
      const id = await addBackground({
        url,
        name,
        uploadDate: Date.now(),
        fileSize: null,
        folder: '',
        ...description,
      });

      show(id);
    });
  };

  const removeNow = async (ids: number[]) => {
    const shown = shownBackground.getState().data?.id;
    const removed = photos.filter(({ id }) => ids.includes(id as number));

    const { favourite } = backgroundState.getState();

    await deleteBackgrounds(ids);

    if (favourite?.image !== undefined && ids.includes(favourite.image)) {
      backgroundState.setState({ favourite: null });
    }

    if (shown !== undefined && ids.includes(shown)) {
      requestNewBackground();
    }

    undoToast(t('toasts.images_removed', { count: ids.length }), () => {
      void change(() => Promise.all(removed.map(addBackground)));
    });
  };

  const remove = (ids: number[]) => change(() => removeNow(ids));

  return { photos, loading, progress, quota, upload, addUrl, remove };
}
