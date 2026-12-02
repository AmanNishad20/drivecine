import { Link } from 'react-router-dom';
import { Menu, Film } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { useAppStore } from '../store/useAppStore';

export function TopNav() {
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);

  return (
    <header className="sticky top-0 z-30 bg-bg/80 backdrop-blur-md border-b border-border">
      <div className="flex items-center gap-4 px-4 md:px-8 h-16">
        <button
          onClick={toggleSidebar}
          aria-label="Open menu"
          className="lg:hidden text-text-muted hover:text-text-primary transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
            <Film className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-lg text-text-primary hidden sm:inline">
            Drivecine
          </span>
        </Link>

        <div className="flex-1 flex justify-center max-w-xl mx-auto">
          <SearchBar />
        </div>

        <div className="w-7 flex-shrink-0" aria-hidden="true" />
      </div>
    </header>
  );
}
