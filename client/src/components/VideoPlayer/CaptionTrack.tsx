import type { CaptionRef } from '../../lib/api';
import { api } from '../../lib/api';

interface CaptionTrackProps {
  captions: CaptionRef[];
}

const LANG_LABELS: Record<string, string> = {
  en: 'English',
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Chinese',
  ru: 'Russian',
};

export function CaptionTracks({ captions }: CaptionTrackProps) {
  return (
    <>
      {captions.map((caption, idx) => (
        <track
          key={caption.id}
          kind="subtitles"
          src={api.captionsUrl(caption.id)}
          srcLang={caption.lang}
          label={LANG_LABELS[caption.lang] || caption.lang.toUpperCase()}
          default={idx === 0}
        />
      ))}
    </>
  );
}

export function getLangLabel(lang: string): string {
  return LANG_LABELS[lang] || lang.toUpperCase();
}
