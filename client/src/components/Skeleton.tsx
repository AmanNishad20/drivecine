export function VideoCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="skeleton aspect-video rounded-xl" />
      <div className="flex gap-3">
        <div className="skeleton h-4 w-3/4 rounded" />
      </div>
      <div className="skeleton h-3 w-1/3 rounded" />
    </div>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="flex-shrink-0 w-64">
      <div className="skeleton aspect-[16/9] rounded-xl" />
      <div className="skeleton h-4 w-2/3 rounded mt-3" />
    </div>
  );
}

export function VideoGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8">
      {Array.from({ length: count }).map((_, i) => (
        <VideoCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CategoryRailSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="flex gap-4 overflow-hidden px-1">
      {Array.from({ length: count }).map((_, i) => (
        <CategoryCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PlayerSkeleton() {
  return (
    <div className="w-full aspect-video skeleton rounded-xl" />
  );
}
