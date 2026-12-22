import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { User as UserIcon } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserDataProvider } from './context/UserDataContext';
import { Layout } from './components/Layout';
import { AuthModal } from './components/AuthModal';

function PageShell({ title, description }: { title: string; description: string }) {
  return (
    <div className="pt-24 px-4 md:px-8 max-w-[1440px] mx-auto">
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-slate-400">{description}</p>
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
        className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-white/20 hover:ring-[#e50914] transition flex items-center justify-center bg-[#e50914]/90 text-xs font-bold text-white"
        aria-label="Account settings"
      >
        {user.photoURL ? (
          <img src={user.photoURL} alt={user.displayName || 'Profile'} className="w-full h-full object-cover" />
        ) : (
          initial
        )}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={openAuthModal}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-xs font-semibold text-white transition"
    >
      <UserIcon className="w-3.5 h-3.5" />
      <span>Sign In</span>
    </button>
  );
}

function AppRoutes() {
  return (
    <>
      <Layout headerRight={<HeaderAccountButton />}>
        <Routes>
          <Route
            path="/"
            element={<PageShell title="Streame" description="Your cinematic library is ready." />}
          />
          <Route
            path="/search"
            element={<PageShell title="Search" description="Discover movies and series." />}
          />
          <Route
            path="/watchlist"
            element={<PageShell title="Watchlist" description="Titles saved for later." />}
          />
          <Route
            path="/addons"
            element={<PageShell title="Addons" description="Manage Stremio addons." />}
          />
          <Route
            path="/settings"
            element={<PageShell title="Settings" description="Account, Debrid, and proxy preferences." />}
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
