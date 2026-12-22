import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Bookmark } from 'lucide-react';
import type { MediaItem } from '../types/media';
import { useUserData } from '../context/UserDataContext';

interface MediaCardProps {
  item: MediaItem;
  className?: string;
}

export function MediaCard({ item, className = '' }: MediaCardProps) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const { isInWatchlist } = useUserData();
  const saved = isInWatchlist(item.type, item.id);

  return (
    <Link
      to={`/title/${item.type}/${encodeURIComponent(item.id)}`}
      className={`group block shrink-0 snap-start ${className}`}
    >
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-[#141414] ring-1 ring-white/[0.08] md:group-hover:ring-white/30 transition-all duration-300 md:group-hover:-translate-y-1 md:group-hover:scale-[1.03] group-active:scale-[0.98] shadow-lg shadow-black/60">
        {!imgLoaded && !imgError && item.poster && (
          <div className="absolute inset-0 skeleton" aria-hidden="true" />
        )}

        {item.poster && !imgError ? (
          <img
            src={item.poster}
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
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-[#1a1a1a]">
            <span className="text-xs font-semibold text-neutral-200 line-clamp-3">{item.title}</span>
            {item.year && <span className="text-[10px] text-neutral-500 mt-1">{item.year}</span>}
          </div>
        )}

        {/* Subtle bottom-corner play overlay for portrait posters on desktop hover */}
        <div className="hidden md:flex absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 via-black/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 items-end justify-end p-2.5 pointer-events-none">
          <span className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shadow-lg">
            <Play className="w-4 h-4 fill-black ml-0.5" />
          </span>
        </div>

        {saved && (
          <span
            className="absolute top-2 right-2 p-1 rounded bg-black/75 border border-white/10 text-[#e50914]"
            aria-label="In My List"
          >
            <Bookmark className="w-3 h-3 fill-[#e50914]" />
          </span>
        )}
      </div>

      <div className="mt-2 px-0.5">
        <p className="text-xs md:text-[13px] font-medium text-neutral-200 truncate group-hover:text-white transition-colors">
          {item.title}
        </p>
        <p className="text-[11px] text-neutral-500 flex items-center gap-1.5 mt-0.5 truncate">
          {item.year && <span>{item.year}</span>}
          {item.year && item.rating && <span aria-hidden="true">·</span>}
          {item.rating && <span>{item.rating.toFixed(1)}</span>}
        </p>
      </div>
    </Link>
  );
}
