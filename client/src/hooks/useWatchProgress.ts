import { useCallback, useEffect, useRef } from 'react';
import { getWatchProgress, setWatchProgress } from '../store/useAppStore';

const SAVE_INTERVAL_MS = 5000;

export function useWatchProgress(fileId: string | undefined) {
  const lastSaved = useRef(0);

  const getSavedPosition = useCallback((): number => {
    if (!fileId) return 0;
    const progress = getWatchProgress(fileId);
    return progress?.position ?? 0;
  }, [fileId]);

  const saveProgress = useCallback(
    (position: number, duration: number, force = false) => {
      if (!fileId) return;
      const now = Date.now();
      if (!force && now - lastSaved.current < SAVE_INTERVAL_MS) return;
      lastSaved.current = now;
      setWatchProgress(fileId, position, duration);
    },
    [fileId]
  );

  return { getSavedPosition, saveProgress };
}
