import { cn } from 'cn';
import { ImagePlusIcon, Link2Icon, UploadIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import { useStore } from 'zustand';

import { cardGrid, lateFade } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';
import { undoToast } from '@/lib/undo-toast';

import {
  addBackground,
  type CustomBackground as Background,
  deleteBackgrounds,
  getAllBackgroundsWithMetadata,
  updateBackgroundMetadata,
} from '@/features/background/api/custom-background-db';
import { sortBackgrounds } from '@/features/background/api/custom-order';
import { generateBlurHash, getImageDimensions } from '@/features/background/media/image-metadata';
import { prepareUpload, sizeOf } from '@/features/background/media/prepare-upload';
import videoCheck from '@/features/background/media/video-check';
import { CustomBackgroundCard } from '@/features/background/options/custom-background-card';
import {
  CustomToolbar,
  SelectionToolbar,
  UploadProgress,
} from '@/features/background/options/custom-toolbar';
import { CustomURLModal } from '@/features/background/options/custom-url-modal';
import { FolderTaggingModal } from '@/features/background/options/folder-tagging-modal';
import { backgroundState, shownBackground } from '@/features/background/state';
import { PackSkeletons } from '@/features/marketplace/components/pack-skeletons';

const accept = {
  'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  'video/*': ['.mp4', '.webm', '.ogg'],
};

const fallbackLimit = 50000000;

const SKELETONS = 8;

export function CustomSettings() {
  const t = useT();
  const sort = useSetting('background.customSort');
  const shownId = useStore(shownBackground, (state) => state.data?.id);

  const [backgrounds, setBackgrounds] = useState<Background[]>([]);
  const [pending, setPending] = useState<File[]>([]);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [quota, setQuota] = useState(fallbackLimit);

  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((estimate) => setQuota(estimate.quota || fallbackLimit))
      .catch(() => setQuota(fallbackLimit));
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await getAllBackgroundsWithMetadata();

        setBackgrounds(list);
        setLoading(false);

        const missing = list.filter((bg) => !bg.dimensions && bg.url && !videoCheck(bg.url));

        for (const bg of missing) {
          try {
            const [dimensions, blurHash] = await Promise.all([
              getImageDimensions(bg.url),
              generateBlurHash(bg.url),
            ]);

            await updateBackgroundMetadata(bg.id as number, { dimensions, blurHash });
          } catch (error) {
            console.warn('Could not extract metadata for existing image:', error);
          }
        }

        if (missing.length) {
          setBackgrounds(await getAllBackgroundsWithMetadata());
        }
      } catch (error) {
        console.error('Error loading backgrounds:', error);
        toast(t('toasts.error'));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [t]);

  const upload = async (files: File[], folder = '') => {
    setProgress({ current: 0, total: files.length });
    const failed: string[] = [];
    let added: number | null = null;

    for (const [index, file] of files.entries()) {
      try {
        const { dataUrl, metadata } = await prepareUpload(file, folder, backgrounds, quota);

        added = await addBackground({
          url: dataUrl,
          uploadDate: Date.now(),
          thumbnail: null,
          ...metadata,
        });

        setBackgrounds(await getAllBackgroundsWithMetadata());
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
      showBackground(added);
    }
  };

  const receive = async (files: File[]) => {
    if (files.length > 1) {
      setPending(files);
    } else {
      await upload(files);
    }
  };

  const addURL = async (url: string) => {
    setAdding(false);

    const [dimensions, blurHash] = await Promise.all([
      getImageDimensions(url).catch(() => null),
      generateBlurHash(url).catch(() => null),
    ]);

    const name = decodeURIComponent(new URL(url).pathname.split('/').pop() || '') || url;

    await change(async () => {
      const id = await addBackground({
        url,
        name,
        uploadDate: Date.now(),
        dimensions,
        blurHash,
        fileSize: null,
        folder: '',
        thumbnail: null,
      });

      showBackground(id);
    });
  };

  const showBackground = (id: number) => {
    backgroundState.setState({ next: id });
    requestNewBackground();
  };

  const choose = (id: number) => {
    if (id !== shownId) {
      backgroundState.setState({ favourite: null });
      showBackground(id);
    }
  };

  const remove = async (ids: number[]) => {
    const shown = shownBackground.getState().data?.id;
    const removed = backgrounds.filter(({ id }) => ids.includes(id as number));

    await deleteBackgrounds(ids);

    if (shown !== undefined && ids.includes(shown)) {
      requestNewBackground();
    }

    undoToast(t('toasts.images_removed', { count: ids.length }), () => {
      void change(() => Promise.all(removed.map(addBackground)));
    });
  };

  const change = async (action: () => Promise<unknown>) => {
    try {
      await action();
      setBackgrounds(await getAllBackgroundsWithMetadata());
    } catch (error) {
      console.error('Error changing backgrounds:', error);
      toast(t('toasts.error'));
    }
  };

  const removeSelected = () => {
    return change(async () => {
      await remove([...selected]);
      setSelected(new Set());
    });
  };

  const toggle = (id: number) => {
    const next = new Set(selected);

    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }

    setSelected(next);
  };

  const selectAll = () => setSelected(new Set(backgrounds.map((bg) => bg.id as number)));

  const protect = async () => {
    try {
      toast(
        t(
          `background.settings.source.persistent_storage.${(await navigator.storage.persist()) ? 'granted' : 'denied'}`,
        ),
      );
    } catch (error) {
      console.error('Storage request error:', error);
      toast(t('background.settings.source.persistent_storage.error'));
    }
  };

  const {
    getRootProps,
    getInputProps,
    isDragActive,
    open: openPicker,
  } = useDropzone({
    accept,
    noClick: true,
    noKeyboard: true,
    disabled: progress !== null,
    onDropAccepted: receive,
    onDropRejected: (rejected) =>
      toast(t('toasts.images_failed', { names: rejected.map(({ file }) => file.name).join(', ') })),
  });

  const sorted = sortBackgrounds(backgrounds, sort);
  const hasVideo = backgrounds.some((bg) => videoCheck(bg.url));
  const empty = !loading && !progress && backgrounds.length === 0;

  const addButtons = (
    <>
      <Button
        onClick={() => setAdding(true)}
        disabled={progress !== null}
        icon={<Link2Icon />}
        label={t('background.settings.source.add_url')}
      />

      <Button
        type={empty ? 'primary' : 'settings'}
        onClick={openPicker}
        disabled={progress !== null}
        icon={<UploadIcon />}
        label={t('background.settings.source.upload')}
      />
    </>
  );

  const toolbar = () => {
    if (progress) {
      return <UploadProgress {...progress} />;
    }

    if (selected.size > 0) {
      return (
        <SelectionToolbar
          count={backgrounds.length}
          selected={selected.size}
          onRemove={removeSelected}
          onSelectAll={selectAll}
          onDeselectAll={() => setSelected(new Set())}
        />
      );
    }

    return (
      sorted.length > 0 && (
        <CustomToolbar
          count={backgrounds.length}
          used={sizeOf(backgrounds)}
          quota={quota}
          onProtect={protect}
        />
      )
    );
  };

  const images = () => {
    if (empty) {
      return (
        <EmptyState
          className="flex-1"
          icon={<ImagePlusIcon />}
          title={t('background.widget.no_images.title')}
          description={t('background.settings.source.custom.empty')}
        >
          <div className="flex flex-wrap justify-center gap-2">{addButtons}</div>
        </EmptyState>
      );
    }

    if (sorted.length === 0) {
      return (
        <PackSkeletons
          count={Math.min(progress?.total ?? SKELETONS, SKELETONS)}
          className={cn(cardGrid, lateFade)}
        />
      );
    }

    return (
      <ul className={cn(cardGrid, 'm-0 list-none p-0')}>
        {sorted.map((bg) => {
          const id = bg.id as number;

          return (
            <CustomBackgroundCard
              key={id}
              bg={bg}
              shown={id === shownId}
              selected={selected.has(id)}
              selecting={selected.size > 0}
              onShow={() => choose(id)}
              onToggle={() => toggle(id)}
              onRemove={() => void change(() => remove([id]))}
            />
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <Header title={t('background.settings.source.custom.title')}>
        {!empty && !loading && addButtons}
      </Header>

      <div
        {...getRootProps({
          'aria-busy': loading || progress !== null,
          className: 'relative flex flex-1 flex-col gap-6',
        })}
      >
        <input {...getInputProps({ className: 'absolute' })} />

        {toolbar()}
        {images()}

        {isDragActive && (
          <div className="pointer-events-none absolute -inset-2 z-2 flex justify-center rounded-(--radius-panel) bg-background/85 ring-2 ring-brand">
            <span className="sticky top-1/3 flex h-fit flex-col items-center gap-2 py-6 text-[15px] font-semibold text-foreground [&>svg]:text-[32px] [&>svg]:text-brand-ink">
              <ImagePlusIcon aria-hidden />
              {t('background.settings.source.drop_to_upload')}
            </span>
          </div>
        )}
      </div>

      {hasVideo && (
        <Group>
          <SwitchRow
            name="background.videoLoop"
            title={t('background.settings.source.loop_video')}
          />

          <SwitchRow
            name="background.videoMute"
            title={t('background.settings.source.mute_video')}
          />
        </Group>
      )}

      <Modal
        open={pending.length > 0}
        onClose={() => setPending([])}
        title={t('background.settings.source.tag.title')}
      >
        <FolderTaggingModal
          files={pending}
          onConfirm={async (folder) => {
            const files = pending;

            setPending([]);
            await upload(files, folder);
          }}
          onCancel={() => setPending([])}
        />
      </Modal>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title={t('background.settings.source.add_url')}
      >
        <CustomURLModal onAdd={addURL} onCancel={() => setAdding(false)} />
      </Modal>
    </>
  );
}
