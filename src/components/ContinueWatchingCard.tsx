import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, X } from 'lucide-react';
import type { ContinueWatchingItem } from '../types/media';

interface ContinueWatchingCardProps {
  item: ContinueWatchingItem;
  onRemove: (key: string) => void;
}

function formatRemaining(currentTime: number, duration: number): string {
  if (!duration || duration <= 0) return 'Resume';
  const remainingSec = Math.max(0, Math.floor(duration - currentTime));
  const mins = Math.ceil(remainingSec / 60);
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m left`;
  }
  return `${mins}m left`;
}

export function ContinueWatchingCard({ item, onRemove }: ContinueWatchingCardProps) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const percent =
    item.duration > 0 ? Math.min(100, Math.max(2, (item.currentTime / item.duration) * 100)) : 8;

  const targetPath =
    item.type === 'series' && item.season && item.episode
      ? `/title/${item.type}/${encodeURIComponent(item.id)}?season=${item.season}&episode=${item.episode}`
      : `/title/${item.type}/${encodeURIComponent(item.id)}`;

  const image = item.backdrop || item.poster;

  return (
    <div className="relative group shrink-0 snap-start w-[240px] sm:w-[276px] md:w-[308px]">
      <Link to={targetPath} className="block">
        <div className="relative aspect-video rounded-lg overflow-hidden bg-[#141414] ring-1 ring-white/[0.08] md:group-hover:ring-white/30 transition-all duration-300 md:group-hover:-translate-y-0.5 md:group-hover:scale-[1.02] shadow-lg shadow-black/60">
          {!imgLoaded && !imgError && image && (
            <div className="absolute inset-0 skeleton" aria-hidden="true" />
          )}

          {image && !imgError ? (
            <img
              src={image}
              alt={item.title}
              loading="lazy"
              onLoad={() => setImgLoaded(true)}
              onError={() => {
                setImgError(true);
                setImgLoaded(true);
              }}
              className={`w-full h-full object-cover transition-all duration-500 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : (
            <div className="w-full h-full bg-[#1a1a1a]" />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

          {/* Centered play overlay for landscape cards */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="w-11 h-11 rounded-full bg-black/60 backdrop-blur-md border border-white/25 flex items-center justify-center group-hover:bg-[#e50914] group-hover:border-[#e50914] transition-colors">
              <Play className="w-4 h-4 fill-white text-white ml-0.5" />
            </span>
          </div>

          <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-white truncate">{item.title}</p>
              <p className="text-[11px] text-neutral-300 truncate">
                {item.type === 'series' && item.season && item.episode
                  ? `S${item.season} E${item.episode}${item.episodeTitle ? ` · ${item.episodeTitle}` : ''}`
                  : formatRemaining(item.currentTime, item.duration)}
              </p>
            </div>
            {item.type === 'series' && item.duration > 0 && (
              <span className="shrink-0 text-[10px] font-medium text-neutral-300 bg-black/70 px-1.5 py-0.5 rounded">
                {formatRemaining(item.currentTime, item.duration)}
              </span>
            )}
          </div>

          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/20">
            <div
              className="h-full bg-[#e50914] transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onRemove(item.key);
        }}
        aria-label={`Remove ${item.title} from Continue Watching`}
        className="absolute top-1.5 right-1.5 w-9 h-9 flex items-center justify-center rounded-full bg-black/75 hover:bg-black text-neutral-300 hover:text-white border border-white/[0.08] opacity-90 md:opacity-0 md:group-hover:opacity-100 transition"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
