import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, Check, Star } from 'lucide-react';
import type { MediaItem } from '../types/media';
import { useUserData } from '../context/UserDataContext';

interface HeroBannerProps {
  items: MediaItem[];
}

export function HeroBanner({ items }: HeroBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const { isInWatchlist, toggleWatchlist } = useUserData();

  useEffect(() => {
    if (items.length <= 1) return;
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 8000);
    return () => window.clearInterval(interval);
  }, [items.length]);

  if (items.length === 0) {
    return (
      <div className="relative w-full min-h-[64dvh] md:min-h-[75dvh] skeleton flex items-end">
        <div className="w-full max-w-[1440px] mx-auto px-4 md:px-8 pb-12 space-y-3">
          <div className="h-10 w-64 max-w-full rounded-lg bg-white/10" />
          <div className="h-4 w-80 max-w-full rounded bg-white/10" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-32 rounded-xl bg-white/15" />
            <div className="h-11 w-36 rounded-xl bg-white/10" />
          </div>
        </div>
      </div>
    );
  }

  const item = items[activeIndex] ?? items[0];
  const saved = isInWatchlist(item.type, item.id);
  const detailPath = `/title/${item.type}/${encodeURIComponent(item.id)}`;

  return (
    <section className="relative w-full min-h-[64dvh] md:min-h-[76dvh] flex items-end overflow-hidden bg-[#0b0b0f]">
      {item.backdrop || item.poster ? (
        <img
          key={item.id}
          src={item.backdrop || item.poster}
          alt={item.title}
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#2a0b10] via-[#12121a] to-[#0b0b0f]" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0f] via-[#0b0b0f]/45 to-[#0b0b0f]/30" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0b0b0f]/90 via-[#0b0b0f]/35 to-transparent" />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 md:px-8 pb-10 md:pb-14 pt-[calc(6.5rem+env(safe-area-inset-top,0px))]">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-200 mb-3">
            <span className="px-2 py-0.5 rounded bg-[#e50914] text-white font-semibold uppercase tracking-wider text-[10px]">
              {item.type === 'series' ? 'Series' : 'Movie'}
            </span>
            {item.rating && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 backdrop-blur-md text-amber-300 font-semibold">
                <Star className="w-3 h-3 fill-amber-300" />
                {item.rating.toFixed(1)}
              </span>
            )}
            {item.year && (
              <span className="px-2 py-0.5 rounded bg-black/40 backdrop-blur-md text-slate-200">
                {item.year}
              </span>
            )}
            {(item.genres ?? []).slice(0, 3).map((genre) => (
              <span
                key={genre}
                className="px-2 py-0.5 rounded bg-white/10 backdrop-blur-md text-slate-200"
              >
                {genre}
              </span>
            ))}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
            {item.title}
          </h1>

          {item.overview && (
            <p className="mt-3 text-sm md:text-base text-slate-200/90 leading-relaxed line-clamp-3 drop-shadow">
              {item.overview}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={detailPath}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#e50914] hover:bg-[#f6121d] active:scale-[0.98] text-white font-semibold text-sm shadow-lg shadow-red-950/50 transition"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Play</span>
            </Link>

            <button
              type="button"
              onClick={() =>
                toggleWatchlist({
                  id: item.id,
                  imdbId: item.imdbId,
                  tmdbId: item.tmdbId,
                  type: item.type,
                  title: item.title,
                  year: item.year,
                  rating: item.rating,
                  poster: item.poster,
                  backdrop: item.backdrop,
                })
              }
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl backdrop-blur-md font-semibold text-sm border transition active:scale-[0.98] ${
                saved
                  ? 'bg-white/20 border-white/30 text-white'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              }`}
            >
              {saved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{saved ? 'In Watchlist' : 'Watchlist'}</span>
            </button>
          </div>
        </div>

        {items.length > 1 && (
          <div className="mt-5 flex items-center gap-1" aria-label="Featured titles">
            {items.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Show ${slide.title}`}
                className="min-h-[44px] px-1 flex items-center justify-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeIndex ? 'w-8 bg-[#e50914]' : 'w-2.5 bg-white/30 hover:bg-white/60'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
