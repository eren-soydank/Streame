import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Loader2, User as UserIcon } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserDataProvider } from './context/UserDataContext';
import { Layout } from './components/Layout';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { DownloadsPage } from './pages/DownloadsPage';
import { DetailPage } from './pages/DetailPage';
import { AddonsPage } from './pages/AddonsPage';
import { SettingsPage } from './pages/SettingsPage';

const PlayerPage = lazy(() =>
  import('./pages/PlayerPage').then((m) => ({ default: m.PlayerPage }))
);

function PlayerFallback() {
  return (
    <div className="min-h-[100dvh] bg-black flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#e50914] animate-spin" />
    </div>
  );
}

function HeaderAccountButton() {
  const { user, openAuthModal } = useAuth();

  if (user) {
    const initial = (user.displayName || user.email || 'U')[0].toUpperCase();
    return (
      <Link
        to="/settings"
        className="min-w-[44px] min-h-[44px] flex items-center justify-center"
        aria-label="Account settings"
      >
        <span className="w-8 h-8 md:w-9 md:h-9 rounded-md overflow-hidden ring-1 ring-white/[0.12] hover:ring-[#e50914] transition flex items-center justify-center bg-[#b91c1c] text-xs font-bold text-white">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Profile'}
              className="w-full h-full object-cover"
            />
          ) : (
            initial
          )}
        </span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={openAuthModal}
      className="min-h-[40px] flex items-center gap-1.5 px-3.5 rounded-md bg-[#1a1a1a]/90 hover:bg-[#242424] border border-white/[0.08] text-xs font-medium text-white transition"
    >
      <UserIcon className="w-3.5 h-3.5 text-neutral-300" />
      <span>Sign In</span>
    </button>
  );
}

function AppRoutes() {
  return (
    <>
      <Layout headerRight={<HeaderAccountButton />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/downloads" element={<DownloadsPage />} />
          <Route path="/title/:type/:id" element={<DetailPage />} />
          <Route path="/addons" element={<AddonsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route
            path="/watch/:type/:id"
            element={
              <Suspense fallback={<PlayerFallback />}>
                <PlayerPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
      <AuthModal />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <UserDataProvider>
          <AppRoutes />
        </UserDataProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
