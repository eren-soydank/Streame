import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, Link } from 'react-router-dom';
import { Home, Search, Bookmark, Download, Puzzle, Settings } from 'lucide-react';
import { BrandWordmark } from './BrandWordmark';

interface LayoutProps {
  children: ReactNode;
  headerRight?: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/search', label: 'Search', icon: Search, end: false },
  { to: '/watchlist', label: 'My List', icon: Bookmark, end: false },
  { to: '/downloads', label: 'Downloads', icon: Download, end: false },
  { to: '/addons', label: 'Addons', icon: Puzzle, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

export function Layout({ children, headerRight }: LayoutProps) {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isPlayerRoute = location.pathname.startsWith('/watch/');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (isPlayerRoute) {
    return <main className="min-h-[100dvh] bg-black text-white">{children}</main>;
  }

  return (
    <div className="min-h-[100dvh] bg-black text-white flex flex-col">
      <header
        className={`fixed top-0 inset-x-0 z-40 pt-safe transition-all duration-300 ${
          scrolled
            ? 'bg-black/92 backdrop-blur-xl border-b border-white/[0.08]'
            : 'bg-gradient-to-b from-black/80 via-black/35 to-transparent'
        }`}
      >
        <div className="max-w-[1600px] mx-auto page-gutter h-14 md:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8 lg:gap-10 min-w-0">
            <Link to="/" className="shrink-0 flex items-center py-1" aria-label="Streame Home">
              <BrandWordmark className="h-[22px] md:h-6 w-auto" />
            </Link>

            <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
              {NAV_ITEMS.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `relative py-2 text-sm font-medium transition-colors ${
                      isActive ? 'text-white' : 'text-neutral-400 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{label}</span>
                      {isActive && (
                        <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#e50914]" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">{headerRight}</div>
        </div>
      </header>

      <main className="flex-1 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-14">
        {children}
      </main>

      <nav
        aria-label="Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe pl-safe pr-safe bg-black/92 backdrop-blur-2xl border-t border-white/[0.08]"
      >
        <div className="grid grid-cols-6 h-16">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative min-w-0 flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-[#e50914]' : 'text-neutral-500 active:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-0 w-7 h-[2px] rounded-b-full bg-[#e50914]" />
                  )}
                  <Icon
                    className="w-5 h-5"
                    strokeWidth={isActive ? 2.4 : 1.75}
                  />
                  <span className={`text-[9.5px] sm:text-[10px] tracking-tight truncate max-w-full px-0.5 ${isActive ? 'font-semibold text-white' : 'font-medium'}`}>
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
