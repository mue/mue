import { useEffect, useState, type RefObject } from 'react';

import { useSetting } from '@/lib/settings';

import { useVideoPaused } from '@/features/background/hooks/use-video-paused';

export function useVideoPlayback(videoRef: RefObject<HTMLVideoElement | null>) {
  const mute = useSetting('background.videoMute');
  const loop = useSetting('background.videoLoop');
  const volume = useSetting('background.videoVolume');
  const speed = useSetting('background.videoSpeed');
  const paused = useVideoPaused();

  const [soundBlocked, setSoundBlocked] = useState(false);

  const muted = mute || soundBlocked;

  useEffect(() => {
    const element = videoRef.current;

    if (element) {
      element.volume = volume / 100;
      element.defaultPlaybackRate = speed / 100;
      element.playbackRate = speed / 100;
    }
  }, [videoRef, volume, speed]);

  useEffect(() => {
    const element = videoRef.current;

    if (paused) {
      element?.pause();
    } else if (loop || !element?.ended) {
      element?.play().catch((error: Error) => {
        if (error.name === 'NotAllowedError' && !muted) {
          setSoundBlocked(true);
        }
      });
    }
  }, [videoRef, loop, paused, muted]);

  useEffect(() => {
    if (!soundBlocked) {
      return;
    }

    const allow = () => setSoundBlocked(false);

    document.addEventListener('click', allow);
    document.addEventListener('keydown', allow);

    return () => {
      document.removeEventListener('click', allow);
      document.removeEventListener('keydown', allow);
    };
  }, [soundBlocked]);

  return { autoPlay: !paused, muted, loop };
}
