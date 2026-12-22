import { useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MediaItem } from '../types/media';
import { MediaCard } from './MediaCard';

interface MediaCarouselProps {
  title: string;
  items?: MediaItem[];
  loading?: boolean;
  children?: ReactNode;
}

export function MediaCarousel({ title, items, loading = false, children }: MediaCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <section className="relative group/row py-4 md:py-5">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 mb-3 flex items-center justify-between">
        <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-tight text-white">
          {title}
        </h2>
        <div className="hidden md:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${title} left`}
            className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/15 text-slate-300 hover:text-white transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${title} right`}
            className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/15 text-slate-300 hover:text-white transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-3 md:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory px-4 md:px-8 max-w-[1440px] mx-auto pb-1"
      >
        {loading
          ? Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="shrink-0 w-[132px] sm:w-[152px] md:w-[172px] space-y-2"
              >
                <div className="aspect-[2/3] rounded-xl skeleton" />
                <div className="h-3.5 w-4/5 rounded skeleton" />
                <div className="h-2.5 w-1/2 rounded skeleton" />
              </div>
            ))
          : children
            ? children
            : (items ?? []).map((item) => (
                <MediaCard
                  key={`${item.type}-${item.id}`}
                  item={item}
                  className="w-[132px] sm:w-[152px] md:w-[172px]"
                />
              ))}
      </div>
    </section>
  );
}
