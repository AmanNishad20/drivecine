import { NavLink } from 'react-router-dom';
import { Home, Settings, Film, X } from 'lucide-react';
import { useCategories } from '../hooks/useCategories';
import { useAppStore } from '../store/useAppStore';
import { CategoryRailSkeleton } from './Skeleton';

export function Sidebar() {
  const { data: categories, isLoading } = useCategories();
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-surface border-r border-border flex flex-col z-50 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 lg:hidden">
          <span className="font-display font-semibold text-text-primary">Menu</span>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
            className="text-text-muted hover:text-text-primary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-1">
          <NavLink
            to="/"
            end
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-accent/15 text-accent font-medium'
                  : 'text-text-muted hover:bg-white/5 hover:text-text-primary'
              }`
            }
          >
            <Home className="w-4 h-4" />
            Home
          </NavLink>

          <div className="h-px bg-border my-3 mx-3" role="separator" />

          <p className="px-3 text-xs uppercase tracking-wider text-text-muted mb-2 font-medium">
            Categories
          </p>

          {isLoading ? (
            <div className="px-3 flex flex-col gap-3 py-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-4 w-3/4 rounded" />
              ))}
            </div>
          ) : (
            categories?.map((cat) => (
              <NavLink
                key={cat.id}
                to={`/category/${cat.id}`}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-accent/15 text-accent font-medium'
                      : 'text-text-muted hover:bg-white/5 hover:text-text-primary'
                  }`
                }
              >
                <Film className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{cat.name}</span>
              </NavLink>
            ))
          )}

          <div className="h-px bg-border my-3 mx-3" role="separator" />

          <NavLink
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-accent/15 text-accent font-medium'
                  : 'text-text-muted hover:bg-white/5 hover:text-text-primary'
              }`
            }
          >
            <Settings className="w-4 h-4" />
            Settings
          </NavLink>
        </nav>
      </aside>
    </>
  );
}
