import { useEffect, useState } from 'react';
import { Search as SearchIcon, X, Clock, Film } from 'lucide-react';
import type { MediaItem } from '../types/media';
import { searchCatalog } from '../services/catalog';
import { useDebounce } from '../hooks/useDebounce';
import { MediaCard } from '../components/MediaCard';

const RECENT_KEY = 'streame_recent_searches';

function readRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]): void {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 8)));
  } catch {
    // Ignore storage errors
  }
}

export function SearchPage() {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'series'>('all');
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [recent, setRecent] = useState<string[]>(readRecent);

  const debouncedQuery = useDebounce(query, 350);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setHasSearched(true);

    searchCatalog(trimmed, typeFilter, controller.signal)
      .then((items) => {
        setResults(items);
        setLoading(false);
        setRecent((prev) => {
          const next = [trimmed, ...prev.filter((q) => q.toLowerCase() !== trimmed.toLowerCase())].slice(0, 8);
          saveRecent(next);
          return next;
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResults([]);
        setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, typeFilter]);

  const removeRecent = (term: string) => {
    setRecent((prev) => {
      const next = prev.filter((q) => q !== term);
      saveRecent(next);
      return next;
    });
  };

  return (
    <div className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))] md:pt-24 px-4 md:px-8 max-w-[1440px] mx-auto pb-8">
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top,0px))] md:top-16 z-30 -mx-4 px-4 md:mx-0 md:px-0 py-3 bg-[#0b0b0f]/90 backdrop-blur-xl">
        <div className="relative">
          <SearchIcon className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies, series, titles..."
            autoFocus
            className="w-full min-h-[44px] pl-12 pr-12 py-3 rounded-2xl bg-[#1c1c24] border border-white/10 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e50914]/70 focus:ring-2 focus:ring-[#e50914]/20 transition"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {([
            { id: 'all', label: 'All' },
            { id: 'movie', label: 'Movies' },
            { id: 'series', label: 'Series' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`min-h-[44px] px-5 rounded-full text-xs font-semibold transition shrink-0 ${
                typeFilter === tab.id
                  ? 'bg-[#e50914] text-white'
                  : 'bg-[#1c1c24] text-slate-300 hover:bg-white/10 border border-white/[0.06]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {!hasSearched && !loading && (
        <div className="mt-8">
          {recent.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  Recent Searches
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setRecent([]);
                    saveRecent([]);
                  }}
                  className="text-xs text-slate-400 hover:text-white transition"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <div
                    key={term}
                    className="inline-flex items-center gap-0.5 rounded-full bg-[#1c1c24] border border-white/[0.06] pl-4 pr-1 min-h-[40px]"
                  >
                    <button
                      type="button"
                      onClick={() => setQuery(term)}
                      className="text-xs text-slate-200 hover:text-white py-2"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecent(term)}
                      aria-label={`Remove ${term}`}
                      className="w-8 h-8 flex items-center justify-center rounded-full text-slate-500 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#1c1c24] border border-white/[0.06] flex items-center justify-center mb-4">
                <Film className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-base font-semibold text-white">Find your next watch</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Search across movies and series powered by TMDB and Cinemeta.
              </p>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="mt-6 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 md:gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[2/3] rounded-xl skeleton" />
              <div className="h-3.5 w-4/5 rounded skeleton" />
            </div>
          ))}
        </div>
      )}

      {!loading && hasSearched && results.length === 0 && (
        <div className="py-20 text-center">
          <p className="text-base font-semibold text-white">No results for “{debouncedQuery.trim()}”</p>
          <p className="text-xs text-slate-400 mt-1">Try another title or switch the filter to All.</p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="mt-6 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 md:gap-4">
          {results.map((item) => (
            <MediaCard key={`${item.type}-${item.id}`} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
