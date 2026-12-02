import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { api, type Category } from '../lib/api';

export function useCategories() {
  const queryClient = useQueryClient();
  const previousIds = useRef<Set<string> | null>(null);

  const query = useQuery({
    queryKey: ['categories'],
    queryFn: api.getCategories,
    staleTime: 30_000,
    refetchInterval: 60_000, // poll every 60s
  });

  useEffect(() => {
    if (!query.data) return;

    const currentIds = new Set(query.data.map((c) => c.id));

    if (previousIds.current) {
      // Detect new categories
      const newOnes = query.data.filter((c) => !previousIds.current!.has(c.id));
      newOnes.forEach((c) => {
        toast.success(`New category added: ${c.name}`);
      });

      // Detect removed categories
      const removedIds = [...previousIds.current].filter((id) => !currentIds.has(id));
      if (removedIds.length > 0) {
        toast.info(`Category removed`);
        // If currently viewing a removed category, redirect handled in Category.tsx
        queryClient.setQueryData(['removedCategoryIds'], removedIds);
      }
    }

    previousIds.current = currentIds;
  }, [query.data, queryClient]);

  return query;
}

export function useCategory(folderId: string | undefined) {
  return useQuery<Category | undefined>({
    queryKey: ['categories'],
    queryFn: api.getCategories,
    select: (categories) => categories.find((c) => c.id === folderId),
    enabled: !!folderId,
  });
}
