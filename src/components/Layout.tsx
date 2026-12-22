import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, Link } from 'react-router-dom';
import { Home, Search, Bookmark, Puzzle, Settings } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  headerRight?: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/search', label: 'Search', icon: Search, end: false },
  { to: '/watchlist', label: 'Watchlist', icon: Bookmark, end: false },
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
    return <main className="min-h-dvh bg-black text-white">{children}</main>;
  }

  return (
    <div className="min-h-[100dvh] bg-[#0b0b0f] text-white flex flex-col">
      <header
        className={`fixed top-0 inset-x-0 z-40 pt-safe pl-safe pr-safe transition-all duration-300 ${
          scrolled
            ? 'bg-[#0b0b0f]/90 backdrop-blur-xl border-b border-white/[0.06] shadow-lg shadow-black/40'
            : 'bg-gradient-to-b from-[#0b0b0f]/85 via-[#0b0b0f]/40 to-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-14 md:h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0 group">
            <img
              src="/icons/favicon.svg"
              alt="Streame"
              className="w-7 h-7 md:w-8 md:h-8 rounded-lg shadow-md shadow-red-950/40"
            />
            <span className="text-lg md:text-xl font-extrabold tracking-tight text-white">
              Streame<span className="text-[#e50914]">.</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-white bg-white/12'
                      : 'text-slate-300 hover:text-white hover:bg-white/6'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">{headerRight}</div>
        </div>
      </header>

      <main className="flex-1 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-12 pl-safe pr-safe">
        {children}
      </main>

      <nav
        aria-label="Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe pl-safe pr-safe bg-[#0b0b0f]/88 backdrop-blur-2xl border-t border-white/[0.08]"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-[#e50914]' : 'text-slate-400 active:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`}
                    strokeWidth={isActive ? 2.4 : 1.8}
                  />
                  <span className="text-[10px] font-medium tracking-wide">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
