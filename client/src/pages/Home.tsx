import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Info, ChevronUp } from 'lucide-react';
import { useCategories } from '../hooks/useCategories';
import { useRecentVideos } from '../hooks/useVideos';
import { useVideo } from '../hooks/useVideos';
import { CategoryCard } from '../components/CategoryCard';
import { VideoCard } from '../components/VideoCard';
import { CategoryRailSkeleton, VideoGridSkeleton } from '../components/Skeleton';
import { useAppStore } from '../store/useAppStore';
import { getRecentlyWatchedIds } from '../store/useAppStore';
import { api, formatDuration } from '../lib/api';
import { useQuery } from '@tanstack/react-query';

function HeroSection() {
  const { data: recent } = useRecentVideos(1);
  const featured = recent?.[0];

  if (!featured) {
    return <div className="w-full aspect-[21/9] skeleton rounded-2xl mb-10" />;
  }

  return (
    <div className="relative w-full aspect-[21/9] rounded-2xl overflow-hidden mb-10 animate-fade-in">
      {featured.thumbnailUrl ? (
        <img
          src={featured.thumbnailUrl}
          alt=""
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-surface-high to-surface" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-bg/80 via-transparent to-transparent" />

      <div className="absolute bottom-0 left-0 p-6 md:p-10 max-w-xl">
        <span className="inline-block text-xs font-medium text-accent uppercase tracking-wider mb-3">
          Featured
        </span>
        <h1 className="font-display font-bold text-2xl md:text-4xl text-text-primary mb-3 leading-tight">
          {featured.title}
        </h1>
        {featured.description && (
          <p className="text-text-muted text-sm md:text-base line-clamp-2 mb-5">
            {featured.description}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Link
            to={`/watch/${featured.id}`}
            className="flex items-center gap-2 bg-accent hover:bg-accent/90 text-white px-5 py-2.5 rounded-lg font-medium text-sm transition-colors"
          >
            <Play className="w-4 h-4 fill-white" />
            Play
          </Link>
          <Link
            to={`/watch/${featured.id}`}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/15 text-text-primary px-5 py-2.5 rounded-lg font-medium text-sm transition-colors backdrop-blur-sm"
          >
            <Info className="w-4 h-4" />
            More info
          </Link>
        </div>
      </div>
    </div>
  );
}

function Rail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="font-display font-semibold text-lg text-text-primary mb-4 px-1">{title}</h2>
      {children}
    </section>
  );
}

function ContinueWatchingRail() {
  const ids = useMemo(() => getRecentlyWatchedIds(12), []);

  if (ids.length === 0) return null;

  return (
    <Rail title="Continue Watching">
      <div className="flex gap-4 overflow-x-auto scroll-rail pb-2 px-1">
        {ids.map((id) => (
          <ContinueWatchingCard key={id} fileId={id} />
        ))}
      </div>
    </Rail>
  );
}

function ContinueWatchingCard({ fileId }: { fileId: string }) {
  const { data: video } = useVideo(fileId);
  if (!video) return null;

  return (
    <Link to={`/watch/${fileId}`} className="flex-shrink-0 w-64 group">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-surface border border-border">
        {video.thumbnailUrl && (
          <img src={video.thumbnailUrl} alt="" className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Play className="w-8 h-8 text-white fill-white" />
        </div>
      </div>
      <p className="text-sm text-text-primary mt-2 line-clamp-1">{video.title}</p>
    </Link>
  );
}

export function Home() {
  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const { data: recentVideos, isLoading: recentLoading } = useRecentVideos(12);
  const activePill = useAppStore((s) => s.activeCategoryPill);
  const setActivePill = useAppStore((s) => s.setActiveCategoryPill);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    function onScroll() {
      setShowScrollTop(window.scrollY > 600);
    }
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const filteredVideos = useMemo(() => {
    if (!recentVideos) return [];
    if (!activePill) return recentVideos;
    // Recent videos don't include folderId directly without a fetch;
    // pill filtering applies mainly to category-aware views.
    return recentVideos;
  }, [recentVideos, activePill]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-6">
      <HeroSection />

      {categoriesLoading ? (
        <Rail title="Categories">
          <CategoryRailSkeleton />
        </Rail>
      ) : categories && categories.length > 0 ? (
        <Rail title="Categories">
          <div className="flex gap-4 overflow-x-auto scroll-rail pb-2 px-1">
            {categories.map((cat, i) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.4 }}
              >
                <CategoryCard category={cat} />
              </motion.div>
            ))}
          </div>
        </Rail>
      ) : null}

      {/* Category pill tabs */}
      {categories && categories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto scroll-rail pb-4 mb-2 px-1">
          <button
            onClick={() => setActivePill(null)}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
              !activePill
                ? 'bg-accent text-white'
                : 'bg-surface-high text-text-muted hover:text-text-primary'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActivePill(cat.id)}
              className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                activePill === cat.id
                  ? 'bg-accent text-white'
                  : 'bg-surface-high text-text-muted hover:text-text-primary'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      <ContinueWatchingRail />

      {recentLoading ? (
        <Rail title="Recently Added">
          <VideoGridSkeleton count={6} />
        </Rail>
      ) : filteredVideos.length > 0 ? (
        <Rail title="Recently Added">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
            {filteredVideos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </Rail>
      ) : null}

      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className="fixed bottom-6 right-6 w-11 h-11 rounded-full bg-surface-high border border-border shadow-2xl flex items-center justify-center text-text-primary hover:bg-accent hover:text-white transition-colors z-30"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
