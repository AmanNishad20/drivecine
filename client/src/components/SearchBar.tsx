import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useSearch } from '../hooks/useSearch';
import { formatDuration } from '../lib/api';

export function SearchBar() {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const { data, isFetching } = useSearch(query, { limit: 5, debounceMs: 300 });

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) {
      setShowDropdown(false);
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  }

  function highlightMatch(text: string, q: string) {
    if (!q.trim()) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-accent/30 text-text-primary rounded-sm">
          {text.slice(idx, idx + q.length)}
        </mark>
        {text.slice(idx + q.length)}
      </>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <div
          className={`flex items-center gap-2 border-b transition-colors duration-300 ${
            expanded ? 'border-accent' : 'border-border'
          }`}
        >
          <Search className="w-4 h-4 text-text-muted flex-shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => {
              setExpanded(true);
              if (query) setShowDropdown(true);
            }}
            onBlur={() => setExpanded(query.length > 0)}
            placeholder="Search videos..."
            aria-label="Search videos"
            className="w-full bg-transparent py-2 text-sm text-text-primary placeholder:text-text-muted outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setShowDropdown(false);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="text-text-muted hover:text-text-primary transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      {showDropdown && query.trim().length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-surface-high border border-border rounded-lg shadow-2xl overflow-hidden z-50 animate-fade-in">
          {isFetching ? (
            <div className="p-4 text-sm text-text-muted">Searching...</div>
          ) : data && data.results.length > 0 ? (
            <>
              {data.results.slice(0, 5).map((result) => (
                <button
                  key={result.id}
                  onClick={() => {
                    setShowDropdown(false);
                    navigate(`/watch/${result.id}`);
                  }}
                  className="w-full flex items-center gap-3 p-3 hover:bg-white/5 transition-colors text-left"
                >
                  <div className="w-16 h-9 rounded bg-surface flex-shrink-0 overflow-hidden">
                    {result.thumbnailUrl && (
                      <img src={result.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-text-primary truncate">
                      {highlightMatch(result.title, query)}
                    </p>
                    <p className="text-xs text-text-muted">
                      {result.categoryName}
                      {result.duration && ` · ${formatDuration(result.duration)}`}
                    </p>
                  </div>
                </button>
              ))}
              <button
                onClick={handleSubmit}
                className="w-full p-3 text-xs text-accent hover:bg-white/5 transition-colors text-center border-t border-border"
              >
                See all results for "{query}"
              </button>
            </>
          ) : (
            <div className="p-4 text-sm text-text-muted">No results found</div>
          )}
        </div>
      )}
    </div>
  );
}
