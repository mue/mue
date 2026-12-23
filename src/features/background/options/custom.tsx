import { compressAccurately, filetoDataURL } from 'image-conversion';
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { BiSolidFilm } from 'react-icons/bi';
import {
  MdAddPhotoAlternate,
  MdCancel,
  MdChevronLeft,
  MdChevronRight,
  MdFolder,
  MdImage,
  MdOutlineAddLink,
  MdOutlineFileUpload,
  MdPersonalVideo,
} from 'react-icons/md';
import Modal from 'react-modal';
import { toast } from 'react-toastify';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { Checkbox } from '@/components/settings/controls/checkbox';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { useT } from '@/lib/i18n';
import { setRawSetting, useRawSetting } from '@/lib/settings';
import {
  addBackground,
  type CustomBackground as Background,
  deleteBackground,
  deleteMultipleBackgrounds,
  getAllBackgroundsWithMetadata,
  migrateFromLocalStorage,
  updateBackgroundMetadata,
} from '@/features/background/api/custom-background-db';
import { QueueManager } from '@/lib/background-queue';
import {
  extractVideoThumbnail,
  formatBytes,
  generateBlurHash,
  getDataUrlSize,
  getFileName,
  getImageDimensions,
} from '@/features/background/api/image-metadata';
import { generateBlurHashDataUrl } from '@/features/background/api/blur-hash';
import videoCheck from '@/features/background/api/video-check';
import { CustomURLModal } from '@/features/background/options/custom-url-modal';
import { FolderTaggingModal } from '@/features/background/options/folder-tagging-modal';
import { emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';
import { requestNewBackground } from '@/lib/ui';

type Upload = { dataUrl: string; metadata: Omit<Background, 'url' | 'uploadDate'> };

const source = 'modals.main.settings.sections.background.source';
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

const link =
  'ms-[5px] cursor-pointer border-0 bg-transparent p-0 underline transition-opacity duration-200 hover:opacity-80';
const corner =
  'absolute top-2 right-2 z-2 flex items-center justify-center rounded-[4px] bg-black/60 p-1 [&_svg]:text-[20px] [&_svg]:text-white transition-opacity duration-200 group-hover:opacity-0 group-has-checked:opacity-0';

const sizeOf = (list: Background[]) =>
  list.reduce(
    (total, bg) => (bg.url?.startsWith('data:') ? total + getDataUrlSize(bg.url) : total),
    0,
  );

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
  const sort = useRawSetting('customImageSort') || 'date_desc';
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

  const publish = (list: Background[]) => {
    setBackgrounds(list);
    try {
      setRawSetting('customBackground', JSON.stringify(list.map((bg) => bg.url)));
    } catch {
      setRawSetting('customBackgroundCount', list.length.toString());
    }
  };

  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then((estimate) => setQuota(estimate.quota || fallbackLimit))
      .catch(() => setQuota(fallbackLimit));
  }, [backgrounds]);

  useEffect(() => {
    const load = async () => {
      try {
        await migrateFromLocalStorage();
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
  const percent = (used / quota) * 100;

  const prepare = async (file: File, folder: string): Promise<Upload> => {
    const stored = sizeOf(backgrounds);
    const name = getFileName(file, backgrounds.length);

    if (stored / quota > 0.9) {
      await navigator.storage?.persist?.().catch(() => false);
    }

    if (videoCheck(file.type)) {
      if (stored + file.size > quota) throw new Error('no_storage');

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const { thumbnail, dimensions } = await extractVideoThumbnail(dataUrl).catch(() => ({
        thumbnail: null,
        dimensions: null,
      }));

      return {
        dataUrl,
        metadata: { name, dimensions, fileSize: file.size, folder, blurHash: null, thumbnail },
      };
    }

    const compressed = await compressAccurately(file, { size: 450, accuracy: 0.9 });
    if (stored + compressed.size > quota) throw new Error('no_storage');

    const dataUrl = await filetoDataURL(compressed);
    const [dimensions, blurHash] = await Promise.all([
      getImageDimensions(dataUrl),
      generateBlurHash(dataUrl).catch(() => null),
    ]);

    return {
      dataUrl,
      metadata: { name, dimensions, fileSize: getDataUrlSize(dataUrl), folder, blurHash },
    };
  };

  const upload = async (files: File[], folder = '') => {
    setProgress({ current: 0, total: files.length });
    const failed: string[] = [];

    for (const [index, file] of files.entries()) {
      try {
        const { dataUrl, metadata } = await prepare(file, folder);
        await addBackground({ url: dataUrl, uploadDate: Date.now(), thumbnail: null, ...metadata });
        publish(await getAllBackgroundsWithMetadata());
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
    if (bg.id !== undefined) {
      const queue = new QueueManager<number | undefined>('customQueue', 3);
      queue.setQueue([bg.id, ...queue.getQueue().filter((id) => id !== bg.id)]);
    }
    requestNewBackground();
  };

  const closeTagging = () => {
    setTagging(false);
    setPending([]);
  };

  const change = async (action: () => Promise<unknown>, message?: string) => {
    try {
      await action();
      publish(await getAllBackgroundsWithMetadata());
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
          `${source}.persistent_storage_${(await navigator.storage.persist()) ? 'granted' : 'denied'}`,
        ),
      );
    } catch (error) {
      console.error('Storage request error:', error);
      toast(t('modals.main.settings.sections.background.source.persistent_storage_error'));
    }
  };

  const openPicker = () => document.getElementById('bg-input')?.click();

  const stop = (event: DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  if (loading) return loader([t('modals.main.loading')]);
  if (progress) {
    return loader([
      t('modals.main.settings.sections.background.source.uploading', {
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
              <span className={titleStyle}>
                {t('modals.main.settings.sections.background.source.custom_title')}
              </span>
              <span className={subtitleStyle}>
                {t('modals.main.settings.sections.background.source.custom_description')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-[15px]">
            <Button
              type="settings"
              onClick={openPicker}
              icon={<MdOutlineFileUpload />}
              label={t('modals.main.settings.sections.background.source.upload')}
            />
            <Button
              type="settings"
              onClick={() => setAdding(true)}
              icon={<MdOutlineAddLink />}
              label={t('modals.main.settings.sections.background.source.add_url')}
            />
          </div>
        </div>

        <div className="sticky top-[68px] z-89 mb-[15px] flex items-center justify-between border-0 border-b border-solid border-modal-active bg-background py-3">
          <div className="flex items-center gap-2.5 text-[14px] text-glass-muted">
            <span className="flex font-medium text-glass-foreground">
              {t('modals.main.settings.sections.background.source.image_count', { count })}
              <span className="font-normal text-glass-muted">
                {' '}
                · {formatBytes(used)} / {formatBytes(quota)}
                {percent > 80 && typeof navigator.storage?.persist === 'function' && (
                  <Hint
                    label={t(
                      'modals.main.settings.sections.background.source.persistent_storage_tooltip',
                    )}
                  >
                    <div className="relative grid">
                      <button
                        type="button"
                        onClick={protect}
                        className={cn(link, 'text-[13px] text-[#ff5c25]')}
                      >
                        {t('modals.main.settings.sections.background.source.protect_images')}
                      </button>
                    </div>
                  </Hint>
                )}
              </span>
            </span>
            {count > 0 && <span className="opacity-50">·</span>}
            {selected.size > 0 ? (
              <>
                <span className="font-medium">
                  {t('modals.main.settings.sections.background.source.selected', {
                    count: selected.size,
                  })}
                </span>
                <button
                  type="button"
                  onClick={removeSelected}
                  className={cn(link, 'text-[14px] text-[rgb(255_71_87)]')}
                >
                  {t('modals.main.settings.sections.background.source.delete')}
                </button>
                <button
                  type="button"
                  onClick={selected.size < count ? selectAll : () => setSelected(new Set())}
                  className={cn(link, 'text-[14px] text-glass-muted hover:text-glass-foreground')}
                >
                  {selected.size < count
                    ? t('modals.main.settings.sections.background.source.select_all')
                    : t('modals.main.settings.sections.background.source.deselect_all')}
                </button>
              </>
            ) : (
              count > 0 && (
                <button
                  type="button"
                  onClick={selectAll}
                  className={cn(link, 'text-[14px] text-glass-muted hover:text-glass-foreground')}
                >
                  {t('modals.main.settings.sections.background.source.select_all')}
                </button>
              )
            )}
          </div>
          <div className="flex items-center">
            <Dropdown
              name="customImageSort"
              items={sorts.map(([value, key]) => ({
                value,
                text: t(`modals.main.settings.sections.background.source.sort.${key}`),
              }))}
            />
          </div>
        </div>

        <div className="min-h-[200px]">
          {sorted.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-5 p-px">
              {sorted.map((bg, position) => {
                const index = backgrounds.indexOf(bg);
                const video = videoCheck(bg.url);
                const blur =
                  bg.blurHash && !video ? generateBlurHashDataUrl(bg.blurHash, 32, 32) : null;
                const neighbour = (offset: number) => {
                  const target = sorted[position + offset];
                  if (target) showBackground(target);
                };

                return (
                  <div
                    key={index}
                    role="presentation"
                    onClick={(event) => {
                      if (!(event.target as HTMLElement).closest('[data-nav]')) toggle(index);
                    }}
                    className="group relative cursor-pointer overflow-hidden rounded-[12px] bg-modal-secondary shadow-[0_0_0_1px_var(--glass-ring)] transition-all duration-300 hover:-translate-y-1"
                  >
                    <div
                      className={cn(
                        'absolute top-2 left-2 z-12 opacity-0 transition-opacity duration-200 group-hover:opacity-100 has-checked:opacity-100',
                        selected.size > 0 && 'opacity-100',
                      )}
                    >
                      <input
                        type="checkbox"
                        aria-label={
                          bg.name || t('modals.main.settings.sections.background.source.unnamed')
                        }
                        checked={selected.has(index)}
                        onChange={() => toggle(index)}
                        className="relative size-5 cursor-pointer appearance-none rounded-[4px] border-2 border-solid border-white bg-black/60 shadow-[0_2px_8px_rgb(0_0_0/30%)] backdrop-blur-[4px] transition-all duration-200 checked:border-[#ff5c25] checked:bg-[#ff5c25] checked:after:absolute checked:after:top-0.5 checked:after:left-[5px] checked:after:h-2.5 checked:after:w-[5px] checked:after:rotate-45 checked:after:border-0 checked:after:border-r-2 checked:after:border-b-2 checked:after:border-solid checked:after:border-white checked:after:content-[''] hover:scale-110 hover:border-[#ff5c25]"
                      />
                    </div>
                    <div className="relative h-[200px] w-full overflow-hidden bg-modal">
                      {blur && (
                        <div
                          className="absolute inset-0 z-0 bg-cover bg-center blur-[20px]"
                          style={{ backgroundImage: `url(${blur})` }}
                        />
                      )}
                      {video && !bg.thumbnail ? (
                        <div className="flex size-full items-center justify-center bg-modal">
                          <MdPersonalVideo className="text-[60px] text-glass-muted" />
                        </div>
                      ) : (
                        <>
                          <img
                            alt={
                              bg.name ||
                              t('modals.main.settings.sections.background.source.unnamed')
                            }
                            src={video ? (bg.thumbnail as string) : bg.url}
                            loading="lazy"
                            className="relative z-1 size-full object-cover"
                          />
                          <div className={corner}>{video ? <BiSolidFilm /> : <MdImage />}</div>
                        </>
                      )}
                      <div
                        data-nav
                        className="pointer-events-none absolute top-1/2 right-0 left-0 z-2 flex -translate-y-1/2 justify-between px-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      >
                        {(
                          [
                            [-1, <MdChevronLeft key="icon" />, position === 0, 'show_previous'],
                            [
                              1,
                              <MdChevronRight key="icon" />,
                              position === sorted.length - 1,
                              'show_next',
                            ],
                          ] as const
                        ).map(([offset, icon, disabled, label]) => (
                          <button
                            key={offset}
                            type="button"
                            aria-label={t(
                              `modals.main.settings.sections.background.source.${label}`,
                            )}
                            onClick={() => neighbour(offset)}
                            disabled={disabled}
                            className="pointer-events-auto flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-black/60 text-white backdrop-blur-[8px] transition-all duration-200 enabled:hover:scale-110 enabled:hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-30 [&_svg]:text-[24px]"
                          >
                            {icon}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5 p-3">
                      <span
                        className="truncate text-[14px] font-medium text-glass-foreground"
                        title={bg.name}
                      >
                        {bg.name || t('modals.main.settings.sections.background.source.unnamed')}
                      </span>
                      <div className="flex flex-wrap gap-2 text-[12px] text-glass-muted">
                        {bg.dimensions && (
                          <span className="inline-block">
                            {bg.dimensions.width} × {bg.dimensions.height}
                          </span>
                        )}
                        {bg.fileSize ? (
                          <span className="inline-block">{formatBytes(bg.fileSize)}</span>
                        ) : null}
                        {bg.folder && (
                          <span className="inline-block rounded-[4px] bg-modal-active px-2 py-0.5 text-[11px]">
                            {bg.folder}
                          </span>
                        )}
                      </div>
                    </div>
                    <Hint label={t('modals.main.settings.sections.background.source.remove')}>
                      <button
                        type="button"
                        aria-label={t('modals.main.settings.sections.background.source.remove')}
                        onClick={(event) => {
                          event.stopPropagation();
                          void change(() => deleteBackground(index));
                        }}
                        className="absolute top-2 right-2 z-11 flex size-8 cursor-pointer items-center justify-center rounded-full border-0 bg-[rgb(255_71_87/90%)] text-white opacity-0 shadow-[0_2px_8px_rgb(0_0_0/30%)] transition-all duration-200 group-hover:opacity-100 group-has-checked:opacity-100 hover:scale-110 hover:bg-[rgb(255_71_87)] [&_svg]:text-[20px]"
                      >
                        <MdCancel />
                      </button>
                    </Hint>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-[400px] items-center justify-center px-5 py-[60px] [&_button]:px-5">
              <div className={emptyNewMessage}>
                <MdAddPhotoAlternate />
                <span className="text-[18px] font-medium text-glass-foreground">
                  {t('modals.main.settings.sections.background.source.drop_to_upload')}
                </span>
                <span className="text-[14px] text-glass-muted">
                  {t('modals.main.settings.sections.background.source.formats', {
                    list: 'jpeg, png, webp, webm, gif, mp4, webm, ogg',
                  })}
                </span>
                <Button
                  type="settings"
                  onClick={openPicker}
                  icon={<MdFolder />}
                  label={t('modals.main.settings.sections.background.source.select')}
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
          <Checkbox
            name="backgroundVideoLoop"
            text={t('modals.main.settings.sections.background.source.loop_video')}
          />
          <Checkbox
            name="backgroundVideoMute"
            text={t('modals.main.settings.sections.background.source.mute_video')}
          />
        </>
      )}

      <Modal
        closeTimeoutMS={100}
        onRequestClose={closeTagging}
        isOpen={tagging}
        className="Modal resetmodal mainModal"
        overlayClassName="Overlay resetoverlay"
        ariaHideApp={false}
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
        closeTimeoutMS={100}
        onRequestClose={() => setAdding(false)}
        isOpen={adding}
        className="Modal resetmodal mainModal"
        overlayClassName="Overlay resetoverlay"
        ariaHideApp={false}
      >
        <CustomURLModal onAdd={addURL} onCancel={() => setAdding(false)} />
      </Modal>
    </>
  );
}

export default CustomSettings;
