import { useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Play, Captions } from 'lucide-react';
import type { Video } from '../lib/api';
import { formatDuration, formatRelativeDate } from '../lib/api';

interface VideoCardProps {
  video: Video;
  categoryId?: string;
  categoryLabel?: string;
}

// Samples a handful of pixels from the thumbnail to derive a glow color
function useDominantColor() {
  const [color, setColor] = useState<string>('108, 99, 255'); // fallback to accent

  const sampleImage = useCallback((img: HTMLImageElement) => {
    try {
      const canvas = document.createElement('canvas');
      const size = 10;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      let r = 0,
        g = 0,
        b = 0,
        count = 0;
      // Sample 5 representative pixel positions
      const positions = [0, 20, 44, 68, 88];
      for (const p of positions) {
        const i = p * 4;
        if (i + 2 < data.length) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count++;
        }
      }
      if (count > 0) {
        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);
        // Boost saturation slightly for a richer glow
        setColor(`${r}, ${g}, ${b}`);
      }
    } catch {
      // Canvas tainted by CORS — fall back silently
    }
  }, []);

  return { color, sampleImage };
}

export function VideoCard({ video, categoryId, categoryLabel }: VideoCardProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const { color, sampleImage } = useDominantColor();

  return (
    <Link
      to={`/watch/${video.id}`}
      className="group flex flex-col gap-3 outline-none"
      style={{ ['--glow-color' as string]: color }}
    >
      <div className="card-glow relative aspect-video rounded-xl overflow-hidden bg-surface border border-border">
        {video.thumbnailUrl ? (
          <img
            ref={imgRef}
            src={video.thumbnailUrl}
            alt=""
            crossOrigin="anonymous"
            loading="lazy"
            onLoad={(e) => sampleImage(e.currentTarget)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-surface-high">
            <Play className="w-10 h-10 text-text-muted" />
          </div>
        )}

        {/* Gradient overlay + play icon on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center scale-90 group-hover:scale-100 transition-transform duration-300">
            <Play className="w-6 h-6 text-white fill-white ml-0.5" />
          </div>
        </div>

        {video.duration !== null && (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-text-primary text-xs font-mono">
            {formatDuration(video.duration)}
          </span>
        )}

        {video.hasCaptions && (
          <span className="absolute bottom-2 left-2 w-6 h-6 rounded bg-black/80 flex items-center justify-center">
            <Captions className="w-3.5 h-3.5 text-text-primary" aria-label="Captions available" />
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium text-text-primary line-clamp-2 leading-snug group-hover:text-accent transition-colors">
          {video.title}
        </h3>
        <div className="flex items-center gap-2 text-xs text-text-muted">
          {categoryLabel && categoryId ? (
            <Link
              to={`/category/${categoryId}`}
              onClick={(e) => e.stopPropagation()}
              className="hover:text-accent transition-colors relative z-10"
            >
              {categoryLabel}
            </Link>
          ) : null}
          {categoryLabel && <span aria-hidden="true">·</span>}
          <span>{formatRelativeDate(video.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}
