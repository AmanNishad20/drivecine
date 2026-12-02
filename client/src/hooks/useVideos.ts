import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export type SortOption = 'newest' | 'oldest' | 'az' | 'duration';

const SORT_MAP: Record<SortOption, string> = {
  newest: 'createdTime desc',
  oldest: 'createdTime',
  az: 'name',
  duration: 'createdTime desc', // Drive API can't sort by media duration; we sort client-side if needed
};

export function useVideos(folderId: string | undefined, sort: SortOption = 'newest') {
  return useInfiniteQuery({
    queryKey: ['videos', folderId, sort],
    queryFn: ({ pageParam }) =>
      api.getVideos(folderId!, { limit: 24, pageToken: pageParam, sort: SORT_MAP[sort] }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextPageToken ?? undefined,
    enabled: !!folderId,
    staleTime: 30_000,
  });
}

export function useRecentVideos(limit = 12) {
  return useQuery({
    queryKey: ['videos', 'recent', limit],
    queryFn: () => api.getRecentVideos(limit),
    staleTime: 30_000,
  });
}

export function useVideo(fileId: string | undefined) {
  return useQuery({
    queryKey: ['video', fileId],
    queryFn: () => api.getVideo(fileId!),
    enabled: !!fileId,
    staleTime: 5 * 60_000,
  });
}
