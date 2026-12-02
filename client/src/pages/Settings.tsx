import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';

export function Settings() {
  const autoplayNext = useAppStore((s) => s.autoplayNext);
  const toggleAutoplay = useAppStore((s) => s.toggleAutoplay);
  const [clearing, setClearing] = useState(false);

  function clearWatchHistory() {
    setClearing(true);
    try {
      localStorage.removeItem('drivecine:watch-progress');
      toast.success('Watch history cleared');
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-10">
      <h1 className="font-display font-semibold text-2xl text-text-primary mb-8">Settings</h1>

      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
          <div>
            <p className="text-sm font-medium text-text-primary">Autoplay next video</p>
            <p className="text-xs text-text-muted mt-0.5">
              Automatically play the next related video when one ends.
            </p>
          </div>
          <button
            onClick={toggleAutoplay}
            role="switch"
            aria-checked={autoplayNext}
            className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
              autoplayNext ? 'bg-accent' : 'bg-surface-high'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                autoplayNext ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
          <div>
            <p className="text-sm font-medium text-text-primary">Clear watch history</p>
            <p className="text-xs text-text-muted mt-0.5">
              Removes all saved playback positions stored on this device.
            </p>
          </div>
          <button
            onClick={clearWatchHistory}
            disabled={clearing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-high hover:bg-white/10 text-text-primary text-xs font-medium transition-colors flex-shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
