/**
 * Converts SRT subtitle format to WebVTT format
 */
export function srtToVtt(srtContent) {
  const vttHeader = 'WEBVTT\n\n';
  
  // Normalize line endings
  const normalized = srtContent
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  // Convert timestamps: 00:00:00,000 → 00:00:00.000
  const converted = normalized.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    '$1.$2'
  );

  // Remove sequence numbers (lines that are just a number followed by a blank line)
  const withoutNumbers = converted.replace(
    /^\d+\n(?=\d{2}:\d{2}:\d{2}\.\d{3})/gm,
    ''
  );

  return vttHeader + withoutNumbers;
}

/**
 * Detect if content is SRT format
 */
export function isSrt(content) {
  return /^\d+\s*\n\d{2}:\d{2}:\d{2},\d{3}\s*-->/m.test(content);
}
