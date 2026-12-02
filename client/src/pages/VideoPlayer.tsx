import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Share2, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { useVideo } from '../hooks/useVideos';
import { useVideos } from '../hooks/useVideos';
import { useCategory } from '../hooks/useCategories';
import { Player } from '../components/VideoPlayer/Player';
import { PlayerSkeleton } from '../components/Skeleton';
import { VideoCard } from '../components/VideoCard';
import { useAppStore } from '../store/useAppStore';
import { formatFileSize, formatRelativeDate, formatDuration } from '../lib/api';

export function VideoPlayer() {
  const { fileId } = useParams<{ fileId: string }>();
  const navigate = useNavigate();
  const { data: video, isLoading } = useVideo(fileId);
  const { data: category } = useCategory(video?.folderId);
  const { data: relatedData } = useVideos(video?.folderId);
  const autoplayNext = useAppStore((s) => s.autoplayNext);
  const toggleAutoplay = useAppStore((s) => s.toggleAutoplay);
  const [descExpanded, setDescExpanded] = useState(false);

  const relatedVideos =
    relatedData?.pages.flatMap((p) => p.videos).filter((v) => v.id !== fileId).slice(0, 10) ?? [];

  function handleShare() {
    const url = `${window.location.origin}/watch/${fileId}`;
    navigator.clipboard.writeText(url).then(() => {
      toast.success('Link copied!');
    });
  }

  function playNext() {
    if (relatedVideos.length > 0) {
      navigate(`/watch/${relatedVideos[0].id}`);
    }
  }

  if (isLoading || !video) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-6">
        <PlayerSkeleton />
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        <div>
          <Player
            video={video}
            autoplayNext={autoplayNext}
            onEnded={playNext}
            nextVideoTitle={relatedVideos[0]?.title}
          />

          {/* Metadata panel */}
          <div className="mt-5">
            <nav className="flex items-center gap-1.5 text-xs text-text-muted mb-3" aria-label="Breadcrumb">
              <Link to="/" className="hover:text-text-primary transition-colors">
                Home
              </Link>
              {category && (
                <>
                  <ChevronRight className="w-3 h-3" />
                  <Link to={`/category/${category.id}`} className="hover:text-text-primary transition-colors">
                    {category.name}
                  </Link>
                </>
              )}
            </nav>

            <div className="flex items-start justify-between gap-4 mb-3">
              <h1 className="font-display font-semibold text-xl md:text-2xl text-text-primary leading-snug">
                {video.title}
              </h1>
              <button
                onClick={handleShare}
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-high hover:bg-white/10 text-text-primary text-xs font-medium transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted mb-4">
              <span>{formatRelativeDate(video.createdAt)}</span>
              {video.duration && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{formatDuration(video.duration)}</span>
                </>
              )}
              {video.size && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatFileSize(video.size)}</span>
                </>
              )}
              {category && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link to={`/category/${category.id}`} className="text-accent hover:underline">
                    {category.name}
                  </Link>
                </>
              )}
            </div>

            {video.description && (
              <div className="bg-surface rounded-lg p-4 border border-border mb-4">
                <p className={`text-sm text-text-muted whitespace-pre-wrap ${!descExpanded ? 'line-clamp-3' : ''}`}>
                  {video.description}
                </p>
                {video.description.length > 150 && (
                  <button
                    onClick={() => setDescExpanded((v) => !v)}
                    className="text-xs text-accent mt-2 hover:underline"
                  >
                    {descExpanded ? 'Show less' : 'Show more'}
                  </button>
                )}
              </div>
            )}

            <button
              onClick={toggleAutoplay}
              className="flex items-center gap-2 text-xs text-text-muted hover:text-text-primary transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5" />
              Autoplay next video: <span className={autoplayNext ? 'text-accent' : ''}>{autoplayNext ? 'On' : 'Off'}</span>
            </button>
          </div>
        </div>

        {/* Related videos sidebar */}
        <aside>
          <h2 className="font-display font-semibold text-base text-text-primary mb-4">
            Related Videos
          </h2>
          <div className="flex flex-col gap-4">
            {relatedVideos.map((v) => (
              <RelatedVideoCard key={v.id} video={v} categoryId={category?.id} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function RelatedVideoCard({ video, categoryId }: { video: import('../lib/api').Video; categoryId?: string }) {
  return (
    <Link to={`/watch/${video.id}`} className="flex gap-3 group">
      <div className="relative w-32 aspect-video flex-shrink-0 rounded-lg overflow-hidden bg-surface border border-border">
        {video.thumbnailUrl && (
          <img src={video.thumbnailUrl} alt="" className="w-full h-full object-cover" />
        )}
        {video.duration && (
          <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-text-primary text-[10px] font-mono">
            {formatDuration(video.duration)}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-text-primary line-clamp-2 leading-snug group-hover:text-accent transition-colors">
          {video.title}
        </p>
        <p className="text-xs text-text-muted mt-1">{formatRelativeDate(video.createdAt)}</p>
      </div>
    </Link>
  );
}
