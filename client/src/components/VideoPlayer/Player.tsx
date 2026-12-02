import { useEffect, useRef, useState, useCallback } from 'react';
import { Play } from 'lucide-react';
import { api, type Video } from '../../lib/api';
import { Controls } from './Controls';
import { CaptionTracks } from './CaptionTrack';
import { useWatchProgress } from '../../hooks/useWatchProgress';

interface PlayerProps {
  video: Video;
  autoplayNext: boolean;
  onEnded?: () => void;
  nextVideoTitle?: string;
}

const CONTROLS_HIDE_DELAY = 3000;

export function Player({ video, autoplayNext, onEnded, nextVideoTitle }: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.duration || 0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [activeCaptionLang, setActiveCaptionLang] = useState<string | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const { getSavedPosition, saveProgress } = useWatchProgress(video.id);
  const captionLangs = video.captions.map((c) => c.lang);

  // Restore playback position on mount
  useEffect(() => {
    const saved = getSavedPosition();
    if (saved > 0 && videoRef.current) {
      videoRef.current.currentTime = saved;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id]);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    if (isPlaying) {
      hideControlsTimer.current = setTimeout(() => setControlsVisible(false), CONTROLS_HIDE_DELAY);
    }
  }, [isPlaying]);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setHasStarted(true);
    } else {
      v.pause();
    }
  }

  function handleSeek(time: number) {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = time;
    setCurrentTime(time);
  }

  function handleVolumeChange(vol: number) {
    const v = videoRef.current;
    if (!v) return;
    v.volume = vol;
    v.muted = false;
    setVolume(vol);
    setMuted(false);
  }

  function toggleMute() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }

  function handlePlaybackRateChange(rate: number) {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = rate;
    setPlaybackRate(rate);
  }

  function toggleFullscreen() {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }

  // Fullscreen change listener
  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      const v = videoRef.current;
      if (!v) return;

      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'm':
          toggleMute();
          break;
        case 'f':
          toggleFullscreen();
          break;
        case 'arrowleft':
          v.currentTime = Math.max(0, v.currentTime - 5);
          break;
        case 'arrowright':
          v.currentTime = Math.min(v.duration, v.currentTime + 5);
          break;
        case 'arrowup':
          e.preventDefault();
          handleVolumeChange(Math.min(1, volume + 0.1));
          break;
        case 'arrowdown':
          e.preventDefault();
          handleVolumeChange(Math.max(0, volume - 0.1));
          break;
      }
    }
    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volume]);

  // Countdown to autoplay next
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      onEnded?.();
      return;
    }
    const t = setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(t);
  }, [countdown, onEnded]);

  function handleEnded() {
    saveProgress(0, duration, true); // mark as finished / reset
    if (autoplayNext && onEnded) {
      setCountdown(5);
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-xl overflow-hidden group"
      onMouseMove={showControls}
      onMouseLeave={() => isPlaying && setControlsVisible(false)}
    >
      <video
        ref={videoRef}
        src={api.streamUrl(video.id)}
        className="w-full h-full"
        onClick={togglePlay}
        onPlay={() => {
          setIsPlaying(true);
          setHasStarted(true);
        }}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setCurrentTime(t);
          saveProgress(t, e.currentTarget.duration || duration);
        }}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onProgress={(e) => {
          const v = e.currentTarget;
          if (v.buffered.length > 0) {
            setBuffered(v.buffered.end(v.buffered.length - 1));
          }
        }}
        onEnded={handleEnded}
        playsInline
      >
        <CaptionTracks captions={video.captions} />
      </video>

      {/* Big play button for initial state */}
      {!hasStarted && (
        <button
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 flex items-center justify-center bg-black/40"
        >
          <div className="w-20 h-20 rounded-full bg-accent/90 shadow-glow flex items-center justify-center hover:scale-105 transition-transform">
            <Play className="w-9 h-9 text-white fill-white ml-1" />
          </div>
        </button>
      )}

      {/* Autoplay countdown overlay */}
      {countdown !== null && (
        <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center gap-4 animate-fade-in">
          <p className="text-text-muted text-sm">Up next</p>
          <p className="text-text-primary font-display text-lg text-center px-8 line-clamp-2">
            {nextVideoTitle}
          </p>
          <div className="relative w-14 h-14">
            <svg className="w-14 h-14 -rotate-90">
              <circle cx="28" cy="28" r="24" stroke="#1C1C28" strokeWidth="4" fill="none" />
              <circle
                cx="28"
                cy="28"
                r="24"
                stroke="#6C63FF"
                strokeWidth="4"
                fill="none"
                strokeDasharray={150.8}
                strokeDashoffset={150.8 * (1 - countdown / 5)}
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-text-primary font-mono text-sm">
              {countdown}
            </span>
          </div>
          <button
            onClick={() => setCountdown(null)}
            className="text-xs text-text-muted hover:text-text-primary underline"
          >
            Cancel
          </button>
        </div>
      )}

      <Controls
        videoRef={videoRef}
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        currentTime={currentTime}
        duration={duration}
        buffered={buffered}
        volume={volume}
        muted={muted}
        onVolumeChange={handleVolumeChange}
        onToggleMute={toggleMute}
        onSeek={handleSeek}
        playbackRate={playbackRate}
        onPlaybackRateChange={handlePlaybackRateChange}
        captionLangs={captionLangs}
        activeCaptionLang={activeCaptionLang}
        onCaptionLangChange={setActiveCaptionLang}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        visible={controlsVisible || !isPlaying}
      />
    </div>
  );
}
