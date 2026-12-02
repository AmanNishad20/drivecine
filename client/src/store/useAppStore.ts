import { create } from 'zustand';

interface WatchProgress {
  fileId: string;
  position: number; // seconds
  duration: number;
  updatedAt: number;
}

interface AppState {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  activeCategoryPill: string | null;
  setActiveCategoryPill: (id: string | null) => void;

  autoplayNext: boolean;
  toggleAutoplay: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  activeCategoryPill: null,
  setActiveCategoryPill: (id) => set({ activeCategoryPill: id }),

  autoplayNext: true,
  toggleAutoplay: () => set((s) => ({ autoplayNext: !s.autoplayNext })),
}));

// Watch progress helpers (localStorage-backed, not part of zustand state
// to avoid re-renders on every timeupdate tick)
const WATCH_PROGRESS_KEY = 'drivecine:watch-progress';
const MAX_PROGRESS_ENTRIES = 50;

export function getAllWatchProgress(): Record<string, WatchProgress> {
  try {
    const raw = localStorage.getItem(WATCH_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getWatchProgress(fileId: string): WatchProgress | null {
  const all = getAllWatchProgress();
  return all[fileId] || null;
}

export function setWatchProgress(fileId: string, position: number, duration: number): void {
  try {
    const all = getAllWatchProgress();
    all[fileId] = { fileId, position, duration, updatedAt: Date.now() };

    // Trim to most recent entries
    const entries = Object.entries(all).sort((a, b) => b[1].updatedAt - a[1].updatedAt);
    const trimmed = Object.fromEntries(entries.slice(0, MAX_PROGRESS_ENTRIES));

    localStorage.setItem(WATCH_PROGRESS_KEY, JSON.stringify(trimmed));
  } catch {
    // localStorage unavailable — fail silently
  }
}

export function clearWatchProgress(fileId: string): void {
  try {
    const all = getAllWatchProgress();
    delete all[fileId];
    localStorage.setItem(WATCH_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function getRecentlyWatchedIds(limit = 12): string[] {
  const all = getAllWatchProgress();
  return Object.values(all)
    .filter((p) => p.duration > 0 && p.position / p.duration < 0.95) // exclude finished
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, limit)
    .map((p) => p.fileId);
}
