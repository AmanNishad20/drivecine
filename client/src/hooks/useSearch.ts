import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(handle);
  }, [value, delayMs]);

  return debounced;
}

export function useSearch(query: string, options?: { limit?: number; debounceMs?: number }) {
  const debounced = useDebouncedValue(query, options?.debounceMs ?? 300);

  return useQuery({
    queryKey: ['search', debounced, options?.limit],
    queryFn: () => api.search(debounced, options?.limit),
    enabled: debounced.trim().length > 0,
    staleTime: 30_000,
  });
}
