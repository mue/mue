import { cn } from 'cn';
import { ImagePlusIcon, Link2Icon, UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useStore } from 'zustand';

import { cardGrid, lateFade } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { toast } from '@/lib/toast';

import { sortBackgrounds } from '@/features/background/api/own-photos/custom-order';
import { choosePhoto, useOwnPhotos } from '@/features/background/hooks/use-own-photos';
import { sizeOf } from '@/features/background/media/files/prepare-upload';
import { isVideo } from '@/features/background/media/files/video-check';
import { AddUrlModal } from '@/features/background/options/own-photos/add-url-modal';
import { FolderTaggingModal } from '@/features/background/options/own-photos/folder-tagging-modal';
import { PhotoCard } from '@/features/background/options/own-photos/photo-card';
import {
  SelectionToolbar,
  Toolbar,
  UploadProgress,
} from '@/features/background/options/own-photos/toolbar';
import { VideoSettings } from '@/features/background/options/own-photos/video-settings';
import { shownBackground } from '@/features/background/state';
import { PackSkeletons } from '@/features/marketplace/components/packs/pack-skeletons';

const accept = {
  'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'],
  'video/*': ['.mp4', '.webm', '.ogg'],
};

const SKELETONS = 8;

export function OwnPhotos() {
  const t = useT();
  const sort = useSetting('background.customSort');
  const shownId = useStore(shownBackground, (state) => state.data?.id);
  const { photos, loading, progress, quota, upload, addUrl, remove } = useOwnPhotos();

  const [pending, setPending] = useState<File[]>([]);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const sorted = sortBackgrounds(photos, sort);
  const empty = !loading && !progress && photos.length === 0;

  const receive = async (files: File[]) => {
    if (files.length > 1) {
      setPending(files);
    } else {
      await upload(files);
    }
  };

  const removeSelected = async () => {
    if (await remove([...selected])) {
      setSelected(new Set());
    }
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

  const selectAll = () => setSelected(new Set(photos.map((bg) => bg.id as number)));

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
          count={photos.length}
          selected={selected.size}
          onRemove={removeSelected}
          onSelectAll={selectAll}
          onDeselectAll={() => setSelected(new Set())}
        />
      );
    }

    return (
      sorted.length > 0 && <Toolbar count={photos.length} used={sizeOf(photos)} quota={quota} />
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
            <PhotoCard
              key={id}
              bg={bg}
              shown={id === shownId}
              selected={selected.has(id)}
              selecting={selected.size > 0}
              onShow={() => choosePhoto(id)}
              onToggle={() => toggle(id)}
              onRemove={() => void remove([id])}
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

      {photos.some(isVideo) && <VideoSettings />}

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
        <AddUrlModal
          onAdd={(url) => {
            setAdding(false);
            void addUrl(url);
          }}
          onCancel={() => setAdding(false)}
        />
      </Modal>
    </>
  );
}
