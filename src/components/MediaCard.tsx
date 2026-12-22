import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Bookmark } from 'lucide-react';
import type { MediaItem } from '../types/media';
import { useUserData } from '../context/UserDataContext';

interface MediaCardProps {
  item: MediaItem;
  className?: string;
}

export function MediaCard({ item, className = '' }: MediaCardProps) {
  const [imgError, setImgError] = useState(false);
  const { isInWatchlist } = useUserData();
  const saved = isInWatchlist(item.type, item.id);

  return (
    <Link
      to={`/title/${item.type}/${encodeURIComponent(item.id)}`}
      className={`group block shrink-0 snap-start ${className}`}
    >
      <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-[#1c1c24] ring-1 ring-white/[0.06] group-hover:ring-white/25 transition-all duration-300 group-hover:scale-[1.03] group-active:scale-[0.98] shadow-lg shadow-black/40">
        {item.poster && !imgError ? (
          <img
            src={item.poster}
            alt={item.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-[#23232e] to-[#121218]">
            <span className="text-xs font-bold text-slate-200 line-clamp-3">{item.title}</span>
            {item.year && <span className="text-[10px] text-slate-400 mt-1">{item.year}</span>}
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

        {item.rating && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-semibold text-amber-300">
            <Star className="w-2.5 h-2.5 fill-amber-300" />
            {item.rating.toFixed(1)}
          </span>
        )}

        {saved && (
          <span className="absolute top-2 right-2 p-1 rounded-md bg-[#e50914]/90 text-white shadow">
            <Bookmark className="w-2.5 h-2.5 fill-white" />
          </span>
        )}
      </div>

      <div className="mt-2 px-0.5">
        <p className="text-xs md:text-sm font-medium text-white/95 truncate group-hover:text-white">
          {item.title}
        </p>
        <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
          {item.year && <span>{item.year}</span>}
          {item.year && <span>•</span>}
          <span className="capitalize">{item.type === 'series' ? 'TV' : 'Movie'}</span>
        </p>
      </div>
    </Link>
  );
}
