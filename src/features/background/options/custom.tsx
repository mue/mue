import { cn } from 'cn';
import { FolderIcon, ImagePlusIcon, Link2Icon, UploadIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';

import { cardGrid, subtitleStyle } from '@/components/classes';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Group } from '@/components/settings/group';
import { SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import {
  addBackground,
  type CustomBackground as Background,
  deleteBackgrounds,
  getAllBackgroundsWithMetadata,
  updateBackgroundMetadata,
} from '@/features/background/api/custom-background-db';
import { generateBlurHash, getImageDimensions } from '@/features/background/media/image-metadata';
import { prepareUpload, sizeOf } from '@/features/background/media/prepare-upload';
import videoCheck from '@/features/background/media/video-check';
import { CustomBackgroundCard } from '@/features/background/options/custom-background-card';
import { CustomSelectionBar } from '@/features/background/options/custom-selection-bar';
import { CustomURLModal } from '@/features/background/options/custom-url-modal';
import { FolderTaggingModal } from '@/features/background/options/folder-tagging-modal';
import { backgroundState, shownBackground } from '@/features/background/state';

const accept = {
  'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  'video/*': ['.mp4', '.webm', '.ogg'],
};

const fallbackLimit = 50000000;
const sorts = [
  ['date_desc', 'date_newest'],
  ['date_asc', 'date_oldest'],
  ['name_asc', 'name_asc'],
  ['name_desc', 'name_desc'],
  ['size_asc', 'size_small'],
  ['size_desc', 'size_large'],
] as const;

const compare: Record<string, (a: Background, b: Background) => number> = {
  date_asc: (a, b) => (a.uploadDate || 0) - (b.uploadDate || 0) || (a.id ?? 0) - (b.id ?? 0),
  date_desc: (a, b) => (b.uploadDate || 0) - (a.uploadDate || 0) || (b.id ?? 0) - (a.id ?? 0),
  name_asc: (a, b) => (a.name || '').localeCompare(b.name || ''),
  name_desc: (a, b) => (b.name || '').localeCompare(a.name || ''),
  size_asc: (a, b) => (a.fileSize || 0) - (b.fileSize || 0),
  size_desc: (a, b) => (b.fileSize || 0) - (a.fileSize || 0),
};

const loader = (lines: ReactNode[]) => {
  return (
    <div className="grid h-[300px] place-items-center">
      <div className="flex flex-col items-center gap-[15px]">
        <div className="spinner" />

        {lines.map((line, index) => (
          <span key={index} className={subtitleStyle}>
            {line}
          </span>
        ))}
      </div>
    </div>
  );
};

export function CustomSettings() {
  const t = useT();
  const sort = useSetting('background.customSort');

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

  const used = sizeOf(backgrounds);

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
      toast(`${t('toasts.error')}: ${failed.join(', ')}`);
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

  const remove = async (ids: number[]) => {
    const shown = shownBackground.getState().data?.id;

    await deleteBackgrounds(ids);

    if (shown !== undefined && ids.includes(shown)) {
      requestNewBackground();
    }
  };

  const change = async (action: () => Promise<unknown>, message?: string) => {
    try {
      await action();
      setBackgrounds(await getAllBackgroundsWithMetadata());

      if (message) {
        toast(message);
      }
    } catch (error) {
      console.error('Error changing backgrounds:', error);
      toast(t('toasts.error'));
    }
  };

  const removeSelected = () => {
    return change(async () => {
      await remove([...selected]);
      setSelected(new Set());
    }, t('toasts.deleted'));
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
    onDropAccepted: receive,
    onDropRejected: (rejected) =>
      toast(`${t('toasts.error')}: ${rejected.map(({ file }) => file.name).join(', ')}`),
  });

  if (loading) {
    return loader([t('app.loading')]);
  }

  if (progress) {
    return loader([
      t('background.settings.source.uploading', progress),
      `${Math.round((progress.current / progress.total) * 100)}%`,
    ]);
  }

  const sorted = [...backgrounds].sort(compare[sort] || (() => 0));
  const hasVideo = backgrounds.some((bg) => videoCheck(bg.url));

  return (
    <>
      <div
        {...getRootProps({
          className: cn(
            'flex flex-col gap-4 rounded-[12px] transition-shadow duration-200',
            isDragActive && 'bg-brand/10 ring-2 ring-brand',
          ),
        })}
      >
        <input {...getInputProps()} />

        <Group
          title={t('background.settings.source.custom.title')}
          description={t('background.settings.source.custom.description')}
          action={
            <div className="flex gap-2">
              <Button
                onClick={() => setAdding(true)}
                icon={<Link2Icon />}
                label={t('background.settings.source.add_url')}
              />

              <Button
                onClick={openPicker}
                icon={<UploadIcon />}
                label={t('background.settings.source.upload')}
              />
            </div>
          }
        />

        {backgrounds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CustomSelectionBar
              count={backgrounds.length}
              selected={selected.size}
              used={used}
              quota={quota}
              onProtect={protect}
              onDelete={removeSelected}
              onSelectAll={selectAll}
              onDeselectAll={() => setSelected(new Set())}
            />

            <Dropdown
              label={t('marketplace.library.sort.title')}
              name="background.customSort"
              items={sorts.map(([value, key]) => ({
                value,
                text: t(`background.settings.source.sort.options.${key}`),
              }))}
            />
          </div>
        )}

        <div className="min-h-[200px]">
          {sorted.length > 0 ? (
            <div className={cardGrid}>
              {sorted.map((bg, position) => (
                <CustomBackgroundCard
                  key={bg.id}
                  bg={bg}
                  selected={selected.has(bg.id as number)}
                  selecting={selected.size > 0}
                  first={position === 0}
                  last={position === sorted.length - 1}
                  onToggle={() => toggle(bg.id as number)}
                  onNeighbour={(offset) => {
                    const target = sorted[position + offset];

                    if (target) {
                      showBackground(target.id as number);
                    }
                  }}
                  onRemove={() => void change(() => remove([bg.id as number]))}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<ImagePlusIcon />}
              title={t('background.settings.source.drop_to_upload')}
              description={t('background.settings.source.formats', {
                list: 'jpeg, png, webp, webm, gif, mp4, webm, ogg',
              })}
            >
              <Button
                type="settings"
                onClick={openPicker}
                icon={<FolderIcon />}
                label={t('background.settings.source.select')}
              />
            </EmptyState>
          )}
        </div>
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
