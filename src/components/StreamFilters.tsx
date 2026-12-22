import { Zap, Sparkles, ArrowUpDown } from 'lucide-react';
import type { StreamFilterState, StreamSortOption } from '../types/settings';

interface StreamFiltersProps {
  filters: StreamFilterState;
  onChange: (next: StreamFilterState) => void;
  totalCount: number;
  visibleCount: number;
}

const RESOLUTIONS: Array<{ id: StreamFilterState['resolution']; label: string }> = [
  { id: 'all', label: 'All' },
  { id: '4K', label: '4K' },
  { id: '1080p', label: '1080p' },
  { id: '720p', label: '720p' },
];

export function StreamFilters({
  filters,
  onChange,
  totalCount,
  visibleCount,
}: StreamFiltersProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => onChange({ ...filters, cachedOnly: !filters.cachedOnly })}
          className={`shrink-0 min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-md text-xs font-semibold border transition ${
            filters.cachedOnly
              ? 'bg-white text-black border-white'
              : 'bg-[#1a1a1a] border-white/[0.08] text-neutral-300 hover:bg-[#242424]'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          Cached
        </button>

        <div className="h-5 w-px bg-white/[0.08] shrink-0" />

        {RESOLUTIONS.map((res) => (
          <button
            key={res.id}
            type="button"
            onClick={() => onChange({ ...filters, resolution: res.id })}
            className={`shrink-0 min-h-[40px] px-3.5 rounded-md text-xs font-semibold border transition ${
              filters.resolution === res.id
                ? 'bg-[#e50914] border-[#e50914] text-white'
                : 'bg-[#1a1a1a] border-white/[0.08] text-neutral-300 hover:bg-[#242424]'
            }`}
          >
            {res.label}
          </button>
        ))}

        <div className="h-5 w-px bg-white/[0.08] shrink-0" />

        <button
          type="button"
          onClick={() => onChange({ ...filters, hdrOnly: !filters.hdrOnly })}
          className={`shrink-0 min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-md text-xs font-semibold border transition ${
            filters.hdrOnly
              ? 'bg-white text-black border-white'
              : 'bg-[#1a1a1a] border-white/[0.08] text-neutral-300 hover:bg-[#242424]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          HDR / DV
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-neutral-500">
          Showing <span className="text-neutral-200 font-semibold">{visibleCount}</span> of {totalCount}{' '}
          {totalCount === 1 ? 'stream' : 'streams'}
        </p>

        <div className="shrink-0 min-h-[40px] inline-flex items-center gap-1.5 pl-3 pr-2 rounded-md bg-[#1a1a1a] border border-white/[0.08]">
          <ArrowUpDown className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <select
            aria-label="Sort streams"
            value={filters.sortBy}
            onChange={(e) =>
              onChange({ ...filters, sortBy: e.target.value as StreamSortOption })
            }
            className="bg-transparent text-base sm:text-xs font-medium text-neutral-200 focus:outline-none cursor-pointer pr-1 py-1.5"
          >
            <option value="quality" className="bg-[#1a1a1a]">Quality</option>
            <option value="size-desc" className="bg-[#1a1a1a]">Size: High → Low</option>
            <option value="size-asc" className="bg-[#1a1a1a]">Size: Low → High</option>
          </select>
        </div>
      </div>
    </div>
  );
}
