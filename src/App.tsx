import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';

function PageShell({ title, description }: { title: string; description: string }) {
  return (
    <div className="pt-24 px-4 md:px-8 max-w-[1440px] mx-auto">
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-slate-400">{description}</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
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
    </BrowserRouter>
  );
}
