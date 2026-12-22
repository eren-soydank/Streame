import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Cloud, HardDrive } from 'lucide-react';
import { useUserData } from '../context/UserDataContext';
import { MediaCard } from '../components/MediaCard';
import type { MediaItem } from '../types/media';

export function WatchlistPage() {
  const { watchlist, syncStatus } = useUserData();
  const [filter, setFilter] = useState<'all' | 'movie' | 'series'>('all');

  const filtered = watchlist.filter((item) =>
    filter === 'all' ? true : item.type === filter
  );

  return (
    <div className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))] md:pt-24 max-w-[1600px] mx-auto page-gutter pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">My List</h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            {watchlist.length} {watchlist.length === 1 ? 'title' : 'titles'} saved
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#141414] border border-white/[0.08] text-xs text-neutral-300 w-fit">
          {syncStatus === 'synced' ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-neutral-200" />
              <span>Cloud Synced</span>
            </>
          ) : syncStatus === 'syncing' ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-neutral-400 animate-pulse" />
              <span>Syncing...</span>
            </>
          ) : (
            <>
              <HardDrive className="w-3.5 h-3.5 text-neutral-400" />
              <span>Local</span>
            </>
          )}
        </div>
      </div>

      {watchlist.length > 0 && (
        <div className="flex items-center gap-2 mb-6">
          {([
            { id: 'all', label: 'All' },
            { id: 'movie', label: 'Movies' },
            { id: 'series', label: 'Series' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-4 rounded-md text-xs font-semibold border transition ${
                filter === tab.id
                  ? 'bg-white text-black border-white'
                  : 'bg-[#1a1a1a] text-neutral-300 hover:bg-[#242424] border-white/[0.08]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-xl bg-[#141414] border border-white/[0.08] flex items-center justify-center mb-4">
            <Bookmark className="w-7 h-7 text-neutral-400" />
          </div>
          <h2 className="text-lg font-semibold text-white">
            {watchlist.length === 0 ? 'Your list is empty' : 'No matching titles'}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-xs">
            {watchlist.length === 0
              ? 'Save movies and series to pick up right where you want.'
              : 'Try switching your filter to see other saved titles.'}
          </p>
          {watchlist.length === 0 && (
            <Link
              to="/"
              className="mt-5 min-h-[44px] inline-flex items-center px-6 py-2.5 rounded-md bg-[#e50914] hover:bg-[#f40612] text-white text-sm font-semibold transition"
            >
              Explore Titles
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 md:gap-4">
          {filtered.map((item) => {
            const cardItem: MediaItem = {
              id: item.id,
              imdbId: item.imdbId,
              tmdbId: item.tmdbId,
              type: item.type,
              title: item.title,
              year: item.year,
              rating: item.rating,
              poster: item.poster,
              backdrop: item.backdrop,
              source: item.tmdbId ? 'tmdb' : 'cinemeta',
            };
            return <MediaCard key={`${item.type}-${item.id}`} item={cardItem} />;
          })}
        </div>
      )}
    </div>
  );
}
