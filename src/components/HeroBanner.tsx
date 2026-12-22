import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, Check, Star, Info } from 'lucide-react';
import type { MediaItem } from '../types/media';
import { useUserData } from '../context/UserDataContext';

interface HeroBannerProps {
  items: MediaItem[];
}

export function HeroBanner({ items }: HeroBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [bgLoaded, setBgLoaded] = useState(false);
  const [logoErrorId, setLogoErrorId] = useState<string | null>(null);
  const { isInWatchlist, toggleWatchlist } = useUserData();

  useEffect(() => {
    if (items.length <= 1) return;
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 8500);
    return () => window.clearInterval(interval);
  }, [items.length]);

  const activeItem = items[activeIndex] ?? items[0];

  useEffect(() => {
    setBgLoaded(false);
  }, [activeItem?.id]);

  if (items.length === 0 || !activeItem) {
    return (
      <div className="relative w-full min-h-[68dvh] md:min-h-[78dvh] bg-[#0a0a0a] flex items-end overflow-hidden">
        <div className="absolute inset-0 skeleton" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="relative z-10 w-full max-w-[1600px] mx-auto page-gutter pb-12 space-y-3.5">
          <div className="h-12 w-64 max-w-full rounded-md bg-white/[0.08] animate-pulse" />
          <div className="h-4 w-48 max-w-full rounded bg-white/[0.06] animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-white/[0.06] animate-pulse" />
          <div className="flex gap-3 pt-2">
            <div className="h-11 w-28 rounded-md bg-white/[0.12] animate-pulse" />
            <div className="h-11 w-32 rounded-md bg-white/[0.08] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  const saved = isInWatchlist(activeItem.type, activeItem.id);
  const detailPath = `/title/${activeItem.type}/${encodeURIComponent(activeItem.id)}`;
  const showLogo = Boolean(activeItem.logo && logoErrorId !== activeItem.id);
  const metaParts: string[] = [];
  if (activeItem.year) metaParts.push(activeItem.year);
  if (activeItem.type === 'series') metaParts.push('Series');
  if (activeItem.genres && activeItem.genres.length > 0) {
    metaParts.push(...activeItem.genres.slice(0, 2));
  }

  return (
    <section className="relative w-full min-h-[68dvh] md:min-h-[78dvh] flex items-end overflow-hidden bg-black">
      {!bgLoaded && (
        <div className="absolute inset-0 skeleton" aria-hidden="true" />
      )}

      {activeItem.backdrop || activeItem.poster ? (
        <img
          key={activeItem.id}
          src={activeItem.backdrop || activeItem.poster}
          alt={activeItem.title}
          onLoad={() => setBgLoaded(true)}
          onError={() => setBgLoaded(true)}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
            bgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div className="absolute inset-0 bg-[#0a0a0a]" />
      )}

      {/* Smooth black gradients into pure black canvas */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/25 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black to-transparent pointer-events-none" />

      <div className="relative z-10 w-full max-w-[1600px] mx-auto page-gutter pb-10 md:pb-14 pt-[calc(6.5rem+env(safe-area-inset-top,0px))]">
        <div className="max-w-xl">
          {showLogo ? (
            <img
              key={`${activeItem.id}-logo`}
              src={activeItem.logo}
              alt={activeItem.title}
              onError={() => setLogoErrorId(activeItem.id)}
              className="max-h-20 sm:max-h-24 md:max-h-32 max-w-[min(320px,78vw)] w-auto object-contain object-left mb-4 drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]"
            />
          ) : (
            <h1 className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.03] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
              {activeItem.title}
            </h1>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs md:text-sm font-medium text-neutral-300">
            {activeItem.rating && (
              <span className="inline-flex items-center gap-1 text-white font-semibold">
                <Star className="w-3.5 h-3.5 fill-[#e50914] text-[#e50914]" />
                {activeItem.rating.toFixed(1)}
              </span>
            )}
            {metaParts.map((part) => (
              <span key={part} className="inline-flex items-center gap-2.5">
                <span className="text-neutral-600" aria-hidden="true">·</span>
                <span>{part}</span>
              </span>
            ))}
          </div>

          {activeItem.overview && (
            <p className="mt-3 text-sm md:text-[15px] text-neutral-300/95 leading-relaxed line-clamp-2 sm:line-clamp-3 drop-shadow">
              {activeItem.overview}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Link
              to={detailPath}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-white hover:bg-neutral-200 active:scale-[0.98] text-black font-semibold text-sm transition"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>Play</span>
            </Link>

            <button
              type="button"
              onClick={() =>
                toggleWatchlist({
                  id: activeItem.id,
                  imdbId: activeItem.imdbId,
                  tmdbId: activeItem.tmdbId,
                  type: activeItem.type,
                  title: activeItem.title,
                  year: activeItem.year,
                  rating: activeItem.rating,
                  poster: activeItem.poster,
                  backdrop: activeItem.backdrop,
                })
              }
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#242424]/80 hover:bg-[#333333]/90 backdrop-blur-md border border-white/[0.12] text-white font-semibold text-sm transition active:scale-[0.98]"
            >
              {saved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{saved ? 'In My List' : 'My List'}</span>
            </button>

            <Link
              to={detailPath}
              aria-label={`More info about ${activeItem.title}`}
              className="min-h-[44px] min-w-[44px] hidden sm:inline-flex items-center justify-center rounded-md bg-[#1a1a1a]/75 hover:bg-[#242424]/90 backdrop-blur-md border border-white/[0.08] text-neutral-200 hover:text-white transition"
            >
              <Info className="w-4 h-4" />
            </Link>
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
                  className={`block h-[3px] rounded-full transition-all duration-300 ${
                    idx === activeIndex ? 'w-7 bg-[#e50914]' : 'w-2.5 bg-white/25 hover:bg-white/55'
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
