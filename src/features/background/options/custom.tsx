import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import {
  MdAddPhotoAlternate,
  MdFolder,
  MdOutlineAddLink,
  MdOutlineFileUpload,
} from 'react-icons/md';
import { Modal } from '@/components/ui/modal';
import { toast } from 'react-toastify';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import {
  addBackground,
  type CustomBackground as Background,
  deleteBackground,
  deleteMultipleBackgrounds,
  getAllBackgroundsWithMetadata,
  updateBackgroundMetadata,
} from '@/features/background/api/custom-background-db';
import { backgroundState } from '@/features/background/state';
import { generateBlurHash, getImageDimensions } from '@/features/background/api/image-metadata';
import videoCheck from '@/features/background/api/video-check';
import { prepareUpload, sizeOf } from '@/features/background/api/prepare-upload';
import { CustomBackgroundCard } from '@/features/background/options/custom-background-card';
import { CustomSelectionBar } from '@/features/background/options/custom-selection-bar';
import { CustomURLModal } from '@/features/background/options/custom-url-modal';
import { FolderTaggingModal } from '@/features/background/options/folder-tagging-modal';
import { emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';
import { requestNewBackground } from '@/lib/ui';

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

const loader = (lines: ReactNode[]) => (
  <div className="grid h-[400px] place-items-center [&_button]:px-5">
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

export function CustomSettings() {
  const t = useT();
  const sort = useSetting('background.customSort');
  const [backgrounds, setBackgrounds] = useState<Background[]>([]);
  const [pending, setPending] = useState<File[]>([]);
  const [tagging, setTagging] = useState(false);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [quota, setQuota] = useState(fallbackLimit);
  const dragDepth = useRef(0);

  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((estimate) => setQuota(estimate.quota || fallbackLimit))
      .catch(() => setQuota(fallbackLimit));
  }, [backgrounds]);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await getAllBackgroundsWithMetadata();
        setBackgrounds(list);

        for (const bg of list) {
          if (bg.dimensions || !bg.url || videoCheck(bg.url)) continue;
          try {
            const dimensions = await getImageDimensions(bg.url);
            const blurHash = await generateBlurHash(bg.url);
            await updateBackgroundMetadata(bg.id as number, { dimensions, blurHash });
            setBackgrounds(await getAllBackgroundsWithMetadata());
          } catch (error) {
            console.warn('Could not extract metadata for existing image:', error);
          }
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

    for (const [index, file] of files.entries()) {
      try {
        const { dataUrl, metadata } = await prepareUpload(file, folder, backgrounds, quota);
        await addBackground({ url: dataUrl, uploadDate: Date.now(), thumbnail: null, ...metadata });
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
  };

  const receive = async (files: File[]) => {
    if (files.length > 1) {
      setPending(files);
      setTagging(true);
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
    await change(() =>
      addBackground({
        url,
        name,
        uploadDate: Date.now(),
        dimensions,
        blurHash,
        fileSize: null,
        folder: '',
        thumbnail: null,
      }),
    );
  };

  const showBackground = (bg: Background) => {
    backgroundState.setState({ next: bg.id ?? null });
    requestNewBackground();
  };

  const closeTagging = () => {
    setTagging(false);
    setPending([]);
  };

  const change = async (action: () => Promise<unknown>, message?: string) => {
    try {
      await action();
      setBackgrounds(await getAllBackgroundsWithMetadata());
      if (message) toast(message);
    } catch (error) {
      console.error('Error changing backgrounds:', error);
      toast(t('toasts.error'));
    }
  };

  const removeSelected = () =>
    change(async () => {
      await deleteMultipleBackgrounds([...selected].sort((a, b) => b - a));
      setSelected(new Set());
    }, t('toasts.deleted'));

  const toggle = (index: number) => {
    const next = new Set(selected);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setSelected(next);
  };

  const selectAll = () => setSelected(new Set(backgrounds.map((_, index) => index)));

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

  const openPicker = () => document.getElementById('bg-input')?.click();

  const stop = (event: DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  if (loading) return loader([t('app.loading')]);
  if (progress) {
    return loader([
      t('background.settings.source.uploading', {
        current: progress.current,
        total: progress.total,
      }),
      `${Math.round((progress.current / progress.total) * 100)}%`,
    ]);
  }

  const sorted = [...backgrounds].sort(compare[sort] || (() => 0));
  const hasVideo = sorted.some((bg) => videoCheck(bg.url));
  const count = backgrounds.length;

  return (
    <>
      <div
        onDragOver={stop}
        onDragEnter={(event) => {
          stop(event);
          dragDepth.current++;
          if (event.dataTransfer.items?.length > 0) setDragging(true);
        }}
        onDragLeave={(event) => {
          stop(event);
          dragDepth.current--;
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          stop(event);
          setDragging(false);
          dragDepth.current = 0;
          const files = Array.from(event.dataTransfer.files);
          if (files.length > 0) receive(files);
        }}
        className={cn(
          'mb-[100px] bg-background',
          dragging &&
            'bg-[rgb(255_92_37/10%)] outline-2 -outline-offset-2 outline-[#ff5c25] outline-dashed transition-all duration-200',
        )}
      >
        <div className="sticky top-[-20px] z-90 flex items-center justify-between bg-background pt-[25px] pb-[15px]">
          <div className="flex items-center gap-5 [&>svg]:text-[30px] [&>svg]:text-glass-muted">
            <MdAddPhotoAlternate />
            <div className="flex flex-col">
              <span className={titleStyle}>{t('background.settings.source.custom.title')}</span>
              <span className={subtitleStyle}>
                {t('background.settings.source.custom.description')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-[15px]">
            <Button
              type="settings"
              onClick={openPicker}
              icon={<MdOutlineFileUpload />}
              label={t('background.settings.source.upload')}
            />
            <Button
              type="settings"
              onClick={() => setAdding(true)}
              icon={<MdOutlineAddLink />}
              label={t('background.settings.source.add_url')}
            />
          </div>
        </div>

        <div className="sticky top-[68px] z-89 mb-[15px] flex items-center justify-between border-0 border-b border-solid border-modal-active bg-background py-3">
          <CustomSelectionBar
            count={count}
            selected={selected.size}
            used={used}
            quota={quota}
            onProtect={protect}
            onDelete={removeSelected}
            onSelectAll={selectAll}
            onDeselectAll={() => setSelected(new Set())}
          />
          <div className="flex items-center">
            <Dropdown
              name="background.customSort"
              items={sorts.map(([value, key]) => ({
                value,
                text: t(`background.settings.source.sort.options.${key}`),
              }))}
            />
          </div>
        </div>

        <div className="min-h-[200px]">
          {sorted.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-5 p-px">
              {sorted.map((bg, position) => {
                const index = backgrounds.indexOf(bg);
                return (
                  <CustomBackgroundCard
                    key={index}
                    bg={bg}
                    selected={selected.has(index)}
                    selecting={selected.size > 0}
                    first={position === 0}
                    last={position === sorted.length - 1}
                    onToggle={() => toggle(index)}
                    onNeighbour={(offset) => {
                      const target = sorted[position + offset];
                      if (target) showBackground(target);
                    }}
                    onRemove={() => void change(() => deleteBackground(index))}
                  />
                );
              })}
            </div>
          ) : (
            <div className="flex h-[400px] items-center justify-center px-5 py-[60px] [&_button]:px-5">
              <div className={emptyNewMessage}>
                <MdAddPhotoAlternate />
                <span className="text-[18px] font-medium text-glass-foreground">
                  {t('background.settings.source.drop_to_upload')}
                </span>
                <span className="text-[14px] text-glass-muted">
                  {t('background.settings.source.formats', {
                    list: 'jpeg, png, webp, webm, gif, mp4, webm, ogg',
                  })}
                </span>
                <Button
                  type="settings"
                  onClick={openPicker}
                  icon={<MdFolder />}
                  label={t('background.settings.source.select')}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <FileUpload
        id="bg-input"
        accept="image/jpeg, image/png, image/webp, image/webm, image/gif, video/mp4, video/webm, video/ogg"
        multiple
        loadFunction={(files: File[]) => receive(files)}
      />

      {hasVideo && (
        <>
          <Checkbox name="background.videoLoop" text={t('background.settings.source.loop_video')} />
          <Checkbox name="background.videoMute" text={t('background.settings.source.mute_video')} />
        </>
      )}

      <Modal
        open={tagging}
        onClose={closeTagging}
        title={t('background.settings.source.tag.title')}
      >
        <FolderTaggingModal
          files={pending}
          onConfirm={async (folder) => {
            setTagging(false);
            await upload(pending, folder);
            setPending([]);
          }}
          onCancel={closeTagging}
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

export default CustomSettings;
