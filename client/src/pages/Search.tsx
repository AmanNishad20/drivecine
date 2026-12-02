import { useSearchParams, Link } from 'react-router-dom';
import { useMemo } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import { useSearch } from '../hooks/useSearch';
import { VideoGridSkeleton } from '../components/Skeleton';
import { formatDuration, formatRelativeDate } from '../lib/api';
import type { SearchResult } from '../lib/api';

function highlightText(text: string, query: string) {
  if (!query.trim()) return text;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark key={i} className="bg-accent/30 text-text-primary rounded-sm">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function SearchResultCard({ result, query }: { result: SearchResult; query: string }) {
  return (
    <Link to={`/watch/${result.id}`} className="group flex flex-col gap-3">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-surface border border-border">
        {result.thumbnailUrl ? (
          <img
            src={result.thumbnailUrl}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-surface-high" />
        )}
        {result.duration !== null && (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-text-primary text-xs font-mono">
            {formatDuration(result.duration)}
          </span>
        )}
      </div>
      <div>
        <h3 className="text-sm font-medium text-text-primary line-clamp-2 leading-snug group-hover:text-accent transition-colors">
          {highlightText(result.title, query)}
        </h3>
        {result.description && (
          <p className="text-xs text-text-muted line-clamp-1 mt-1">
            {highlightText(result.description, query)}
          </p>
        )}
        <p className="text-xs text-text-muted mt-1">
          {result.categoryName} · {formatRelativeDate(result.createdAt)}
        </p>
      </div>
    </Link>
  );
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 rounded-full bg-surface-high flex items-center justify-center mb-4">
        <SearchIcon className="w-7 h-7 text-text-muted" />
      </div>
      <p className="text-text-primary font-medium mb-1">No results for "{query}"</p>
      <p className="text-text-muted text-sm">Try different keywords or check your spelling.</p>
    </div>
  );
}

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const { data, isLoading } = useSearch(query, { limit: 50, debounceMs: 0 });

  const grouped = useMemo(() => {
    if (!data) return new Map<string, SearchResult[]>();
    const map = new Map<string, SearchResult[]>();
    for (const result of data.results) {
      const key = result.categoryName;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(result);
    }
    return map;
  }, [data]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-6">
      <h1 className="font-display font-semibold text-xl text-text-primary mb-1">
        Search results for "{query}"
      </h1>
      {data && (
        <p className="text-text-muted text-sm mb-6">
          {data.total} result{data.total !== 1 ? 's' : ''}
        </p>
      )}

      {isLoading ? (
        <VideoGridSkeleton count={8} />
      ) : data && data.results.length > 0 ? (
        <div className="flex flex-col gap-10">
          {[...grouped.entries()].map(([categoryName, results]) => (
            <section key={categoryName}>
              <h2 className="font-display font-semibold text-base text-text-primary mb-4">
                {categoryName}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
                {results.map((result) => (
                  <SearchResultCard key={result.id} result={result} query={query} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState query={query} />
      )}
    </div>
  );
}
