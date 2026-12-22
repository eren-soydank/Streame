import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { HomeCatalogs } from '../types/media';
import { getHomeCatalogs } from '../services/catalog';
import { useUserData } from '../context/UserDataContext';
import { HeroBanner } from '../components/HeroBanner';
import { MediaCarousel } from '../components/MediaCarousel';
import { ContinueWatchingCard } from '../components/ContinueWatchingCard';

export function HomePage() {
  const [catalogs, setCatalogs] = useState<HomeCatalogs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { continueWatching, removeContinueWatching } = useUserData();

  const sortedContinueWatching = useMemo(
    () => [...continueWatching].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
    [continueWatching]
  );

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    getHomeCatalogs(signal)
      .then((data) => {
        setCatalogs(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load catalog.');
        setLoading(false);
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, []);

  return (
    <div className="pb-6">
      <HeroBanner items={catalogs?.heroItems ?? []} />

      {error && (
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 my-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/25 text-sm text-red-200">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => load()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        </div>
      )}

      <div className="relative z-10 -mt-4 md:-mt-6 space-y-2">
        {sortedContinueWatching.length > 0 && (
          <MediaCarousel title="Continue Watching">
            {sortedContinueWatching.map((item) => (
              <ContinueWatchingCard
                key={item.key}
                item={item}
                onRemove={removeContinueWatching}
              />
            ))}
          </MediaCarousel>
        )}

        <MediaCarousel
          title="Trending Movies"
          items={catalogs?.trendingMovies}
          loading={loading}
        />

        <MediaCarousel
          title="Popular Series"
          items={catalogs?.popularSeries}
          loading={loading}
        />

        <MediaCarousel
          title="Top Rated"
          items={catalogs?.topRated}
          loading={loading}
        />
      </div>
    </div>
  );
}
