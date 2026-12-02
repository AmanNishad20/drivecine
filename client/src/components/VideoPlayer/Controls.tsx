import { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Settings,
  Captions,
} from 'lucide-react';
import { formatDuration } from '../../lib/api';
import { getLangLabel } from './CaptionTrack';

interface ControlsProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  isPlaying: boolean;
  onTogglePlay: () => void;
  currentTime: number;
  duration: number;
  buffered: number;
  volume: number;
  muted: boolean;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onSeek: (time: number) => void;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  captionLangs: string[];
  activeCaptionLang: string | null;
  onCaptionLangChange: (lang: string | null) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  visible: boolean;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function Controls({
  videoRef,
  isPlaying,
  onTogglePlay,
  currentTime,
  duration,
  buffered,
  volume,
  muted,
  onVolumeChange,
  onToggleMute,
  onSeek,
  playbackRate,
  onPlaybackRateChange,
  captionLangs,
  activeCaptionLang,
  onCaptionLangChange,
  isFullscreen,
  onToggleFullscreen,
  visible,
}: ControlsProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'speed' | 'captions'>('speed');
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function togglePip() {
    const video = videoRef.current;
    if (!video) return;
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture();
    } else if (document.pictureInPictureEnabled) {
      video.requestPictureInPicture();
    }
  }

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPercent = duration > 0 ? (buffered / duration) * 100 : 0;

  return (
    <div
      className={`absolute bottom-0 left-0 right-0 px-4 pb-3 pt-12 bg-gradient-to-t from-black/90 via-black/50 to-transparent transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Seek bar */}
      <div className="relative mb-3 group/seek">
        <div className="relative h-1 group-hover/seek:h-1.5 transition-all rounded-full bg-white/20">
          <div
            className="absolute h-full bg-white/30 rounded-full"
            style={{ width: `${bufferedPercent}%` }}
          />
          <div
            className="absolute h-full bg-accent rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <input
          type="range"
          className="seek-bar absolute inset-0 w-full h-4 -top-1.5 opacity-0 cursor-pointer"
          min={0}
          max={duration || 0}
          step={0.1}
          value={currentTime}
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          aria-label="Seek"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="text-white hover:text-accent transition-colors"
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
          </button>

          <div className="flex items-center gap-2 group/vol">
            <button
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="text-white hover:text-accent transition-colors"
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>
            <input
              type="range"
              className="seek-bar w-0 group-hover/vol:w-16 transition-all duration-200 overflow-hidden"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label="Volume"
            />
          </div>

          <span className="text-xs font-mono text-white/80 tabular-nums">
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {captionLangs.length > 0 && (
            <button
              onClick={() => onCaptionLangChange(activeCaptionLang ? null : captionLangs[0])}
              aria-label="Toggle captions"
              className={`transition-colors ${activeCaptionLang ? 'text-accent' : 'text-white hover:text-accent'}`}
            >
              <Captions className="w-5 h-5" />
            </button>
          )}

          <div className="relative" ref={settingsRef}>
            <button
              onClick={() => setSettingsOpen((o) => !o)}
              aria-label="Settings"
              aria-expanded={settingsOpen}
              className="text-white hover:text-accent transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>

            {settingsOpen && (
              <div className="absolute bottom-full right-0 mb-3 w-44 bg-surface-high border border-border rounded-lg shadow-2xl overflow-hidden animate-fade-in">
                <div className="flex border-b border-border">
                  <button
                    onClick={() => setSettingsTab('speed')}
                    className={`flex-1 text-xs py-2 ${settingsTab === 'speed' ? 'text-accent font-medium' : 'text-text-muted'}`}
                  >
                    Speed
                  </button>
                  {captionLangs.length > 0 && (
                    <button
                      onClick={() => setSettingsTab('captions')}
                      className={`flex-1 text-xs py-2 ${settingsTab === 'captions' ? 'text-accent font-medium' : 'text-text-muted'}`}
                    >
                      Captions
                    </button>
                  )}
                </div>
                <div className="py-1 max-h-48 overflow-y-auto">
                  {settingsTab === 'speed' &&
                    SPEEDS.map((speed) => (
                      <button
                        key={speed}
                        onClick={() => {
                          onPlaybackRateChange(speed);
                          setSettingsOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-sm hover:bg-white/5 ${
                          playbackRate === speed ? 'text-accent' : 'text-text-primary'
                        }`}
                      >
                        {speed === 1 ? 'Normal' : `${speed}×`}
                      </button>
                    ))}
                  {settingsTab === 'captions' && (
                    <>
                      <button
                        onClick={() => {
                          onCaptionLangChange(null);
                          setSettingsOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-sm hover:bg-white/5 ${
                          !activeCaptionLang ? 'text-accent' : 'text-text-primary'
                        }`}
                      >
                        Off
                      </button>
                      {captionLangs.map((lang) => (
                        <button
                          key={lang}
                          onClick={() => {
                            onCaptionLangChange(lang);
                            setSettingsOpen(false);
                          }}
                          className={`w-full text-left px-3 py-1.5 text-sm hover:bg-white/5 ${
                            activeCaptionLang === lang ? 'text-accent' : 'text-text-primary'
                          }`}
                        >
                          {getLangLabel(lang)}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {document.pictureInPictureEnabled && (
            <button
              onClick={togglePip}
              aria-label="Picture in picture"
              className="text-white hover:text-accent transition-colors"
            >
              <PictureInPicture2 className="w-5 h-5" />
            </button>
          )}

          <button
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="text-white hover:text-accent transition-colors"
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
