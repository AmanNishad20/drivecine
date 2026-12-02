import { Link } from 'react-router-dom';
import { Folder } from 'lucide-react';
import type { Category } from '../lib/api';

interface CategoryCardProps {
  category: Category;
}

export function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link
      to={`/category/${category.id}`}
      className="group flex-shrink-0 w-64 outline-none"
    >
      <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-surface border border-border">
        {category.thumbnailUrl ? (
          <img
            src={category.thumbnailUrl}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-high to-surface">
            <Folder className="w-10 h-10 text-text-muted" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

        {/* Hover shine effect */}
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        <div className="absolute bottom-0 left-0 right-0 p-3 flex items-center justify-between">
          <h3 className="font-display font-semibold text-text-primary text-base leading-tight">
            {category.name}
          </h3>
          <span className="text-xs font-mono text-text-muted bg-black/50 px-1.5 py-0.5 rounded">
            {category.videoCount}
          </span>
        </div>
      </div>
    </Link>
  );
}
