export interface Category {
  id: string;
  name: string;
  thumbnailUrl: string | null;
  videoCount: number;
  createdAt: string;
  modifiedAt: string;
}

export interface CaptionRef {
  id: string;
  lang: string;
  name: string;
}

export interface Video {
  id: string;
  name: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  duration: number | null;
  width?: number | null;
  height?: number | null;
  mimeType: string;
  size: number | null;
  createdAt: string;
  modifiedAt: string;
  hasCaptions: boolean;
  captions: CaptionRef[];
  folderId?: string;
}

export interface VideosResponse {
  videos: Video[];
  nextPageToken: string | null;
  total: number;
}

export interface SearchResult {
  id: string;
  name: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  duration: number | null;
  createdAt: string;
  categoryName: string;
  categoryId: string | null;
  matchType: 'title' | 'description' | 'captions';
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  query: string;
}

const API_BASE = '/api';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  getCategories: () => fetchJson<Category[]>(`${API_BASE}/categories`),

  getVideos: (folderId: string, opts?: { limit?: number; pageToken?: string; sort?: string }) => {
    const params = new URLSearchParams({ folderId });
    if (opts?.limit) params.set('limit', String(opts.limit));
    if (opts?.pageToken) params.set('pageToken', opts.pageToken);
    if (opts?.sort) params.set('sort', opts.sort);
    return fetchJson<VideosResponse>(`${API_BASE}/videos?${params.toString()}`);
  },

  getRecentVideos: (limit = 12) =>
    fetchJson<Video[]>(`${API_BASE}/videos/recent?limit=${limit}`),

  getVideo: (fileId: string) => fetchJson<Video>(`${API_BASE}/videos/${fileId}`),

  search: (query: string, limit = 30) =>
    fetchJson<SearchResponse>(`${API_BASE}/search?q=${encodeURIComponent(query)}&limit=${limit}`),

  streamUrl: (fileId: string) => `${API_BASE}/stream/${fileId}`,

  captionsUrl: (fileId: string) => `${API_BASE}/captions/${fileId}`,
};

export function formatDuration(seconds: number | null): string {
  if (seconds === null || isNaN(seconds)) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number | null): string {
  if (!bytes) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? 's' : ''} ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? 's' : ''} ago`;
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
