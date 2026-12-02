import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Captions } from 'lucide-react';
import { useCategory } from '../hooks/useCategories';
import { useVideos, type SortOption } from '../hooks/useVideos';
import { VideoCard } from '../components/VideoCard';
import { VideoGridSkeleton } from '../components/Skeleton';
import { toast } from 'sonner';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'az', label: 'A–Z' },
  { value: 'duration', label: 'Duration' },
];

export function Category() {
  const { folderId } = useParams<{ folderId: string }>();
  const navigate = useNavigate();
  const { data: category } = useCategory(folderId);
  const [sort, setSort] = useState<SortOption>('newest');
  const [captionsOnly, setCaptionsOnly] = useState(false);

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useVideos(folderId, sort);

  // Redirect if category was removed (detected via polling toast logic upstream)
  useEffect(() => {
    if (!isLoading && !category && folderId) {
      // Give the categories query a moment to settle before redirecting
      const t = setTimeout(() => {
        if (!category) {
          toast.error('This category is no longer available');
          navigate('/');
        }
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [category, isLoading, folderId, navigate]);

  const allVideos = useMemo(() => {
    const videos = data?.pages.flatMap((p) => p.videos) ?? [];
    if (captionsOnly) return videos.filter((v) => v.hasCaptions);
    if (sort === 'duration') {
      return [...videos].sort((a, b) => (b.duration || 0) - (a.duration || 0));
    }
    return videos;
  }, [data, captionsOnly, sort]);

  // Infinite scroll sentinel
  useEffect(() => {
    const sentinel = document.getElementById('load-more-sentinel');
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, allVideos.length]);

  return (
    <div className="max-w-[1600px] mx-auto">
      {/* Hero banner */}
      <div className="relative w-full h-56 md:h-72 overflow-hidden mb-8">
        {category?.thumbnailUrl ? (
          <img
            src={category.thumbnailUrl}
            alt=""
            className="w-full h-full object-cover blur-sm brightness-50 scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-surface-high to-bg" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 px-4 md:px-8 pb-6">
          <nav className="flex items-center gap-1.5 text-xs text-text-muted mb-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-text-primary transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-text-primary">{category?.name || 'Loading...'}</span>
          </nav>
          <h1 className="font-display font-bold text-2xl md:text-4xl text-text-primary">
            {category?.name}
          </h1>
          {category && (
            <p className="text-text-muted text-sm mt-1">{category.videoCount} videos</p>
          )}
        </div>
      </div>

      <div className="px-4 md:px-8 pb-12">
        {/* Sort and filter controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setSort(opt.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  sort === opt.value
                    ? 'bg-accent text-white'
                    : 'bg-surface-high text-text-muted hover:text-text-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCaptionsOnly((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              captionsOnly
                ? 'bg-accent text-white'
                : 'bg-surface-high text-text-muted hover:text-text-primary'
            }`}
          >
            <Captions className="w-3.5 h-3.5" />
            Has captions
          </button>
        </div>

        {isLoading ? (
          <VideoGridSkeleton count={12} />
        ) : allVideos.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
              {allVideos.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
            <div id="load-more-sentinel" className="h-10" />
            {isFetchingNextPage && (
              <p className="text-center text-text-muted text-sm py-4">Loading more...</p>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-text-primary font-medium mb-1">No videos here yet</p>
            <p className="text-text-muted text-sm">
              {captionsOnly ? 'Try turning off the captions filter.' : 'Check back soon.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
