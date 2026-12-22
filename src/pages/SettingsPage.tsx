import { useState } from 'react';
import {
  Cloud,
  HardDrive,
  LogOut,
  Eye,
  EyeOff,
  Save,
  ShieldCheck,
  Globe,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Smartphone,
  PlayCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUserData } from '../context/UserDataContext';
import { DEBRID_PROVIDERS } from '../services/debrid';
import { DEFAULT_PLAYER_OPTIONS } from '../services/externalPlayer';
import { testProxyConnection, type ProxyTestResult } from '../services/proxy';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import type { DebridProvider, DefaultPlayerOption } from '../types/settings';
import { Toast } from '../components/Toast';

export function SettingsPage() {
  const { user, isConfigured, openAuthModal, signOutUser } = useAuth();
  const { settings, updateSettings, syncStatus } = useUserData();
  const { canInstall, isInstalled, triggerInstall } = useInstallPrompt();

  const [provider, setProvider] = useState<DebridProvider>(settings.debrid.provider);
  const [apiKey, setApiKey] = useState(settings.debrid.apiKey);
  const [cachedOnlyDefault, setCachedOnlyDefault] = useState(settings.debrid.cachedOnlyDefault);
  const [preferredQuality, setPreferredQuality] = useState(settings.debrid.preferredQuality);
  const [customProxyUrl, setCustomProxyUrl] = useState(settings.customProxyUrl);
  const [showKey, setShowKey] = useState(false);

  const [testingProxy, setTestingProxy] = useState(false);
  const [proxyResult, setProxyResult] = useState<ProxyTestResult | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' | 'info' } | null>(null);

  const envProxyUrl = import.meta.env.VITE_CORS_PROXY_URL?.trim() ?? '';

  const handleSaveDebrid = () => {
    updateSettings((prev) => ({
      ...prev,
      debrid: {
        provider,
        apiKey: apiKey.trim(),
        cachedOnlyDefault,
        preferredQuality,
      },
    }));
    setToast({ message: 'Debrid settings saved', variant: 'success' });
  };

  const handleSaveProxy = () => {
    updateSettings({ customProxyUrl: customProxyUrl.trim() });
    setToast({ message: 'Proxy URL updated', variant: 'success' });
  };

  const handleTestProxy = async () => {
    const target = customProxyUrl.trim() || envProxyUrl;
    setTestingProxy(true);
    setProxyResult(null);
    const res = await testProxyConnection(target);
    setProxyResult(res);
    setTestingProxy(false);
  };

  const handleDefaultPlayerChange = (next: DefaultPlayerOption, label: string) => {
    updateSettings({ defaultPlayer: next });
    setToast({ message: `Default player set to ${label}`, variant: 'success' });
  };

  const selectedInfo = DEBRID_PROVIDERS.find((p) => p.id === provider);

  return (
    <div className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))] md:pt-24 max-w-4xl mx-auto page-gutter pb-10 space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">Settings</h1>
        <p className="text-xs sm:text-sm text-neutral-400 mt-1">
          Manage your account sync, default player, Debrid credentials, and CORS proxy.
        </p>
      </div>

      {/* Account & Sync */}
      <section className="rounded-lg bg-[#141414] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {syncStatus === 'synced' ? (
              <Cloud className="w-5 h-5 text-white" />
            ) : syncStatus === 'syncing' ? (
              <Cloud className="w-5 h-5 text-neutral-400 animate-pulse" />
            ) : (
              <HardDrive className="w-5 h-5 text-neutral-400" />
            )}
            <div>
              <h2 className="text-base font-bold text-white">Account & Sync</h2>
              <p className="text-xs text-neutral-400">
                {user
                  ? syncStatus === 'synced'
                    ? 'Synced with Firestore'
                    : syncStatus === 'syncing'
                      ? 'Syncing changes...'
                      : 'Sync issue detected'
                  : isConfigured
                    ? 'Sign in to sync across devices'
                    : 'Local storage mode'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="shrink-0 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#242424] hover:bg-[#333333] text-xs font-semibold text-white transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="shrink-0 min-h-[44px] px-5 py-2 rounded-md bg-[#e50914] hover:bg-[#f40612] text-xs font-semibold text-white transition"
            >
              Sign In
            </button>
          )}
        </div>

        {user && (
          <div className="flex items-center gap-3 p-3 rounded-md bg-[#0a0a0a] border border-white/[0.08]">
            <div className="w-10 h-10 rounded-md overflow-hidden bg-[#b91c1c] flex items-center justify-center font-bold text-sm shrink-0">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || 'User'} className="w-full h-full object-cover" />
              ) : (
                (user.displayName || user.email || 'U')[0].toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {user.displayName || 'Streame User'}
              </p>
              <p className="text-xs text-neutral-400 truncate">{user.email}</p>
            </div>
          </div>
        )}

        {canInstall && !isInstalled && (
          <button
            type="button"
            onClick={() => void triggerInstall()}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.08] text-xs font-semibold text-white transition"
          >
            <Smartphone className="w-4 h-4" />
            Install Streame on Home Screen
          </button>
        )}
      </section>

      {/* Default Player */}
      <section className="rounded-lg bg-[#141414] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <PlayCircle className="w-5 h-5 text-[#e50914] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold text-white">Default Player</h2>
            <p className="text-xs text-neutral-400">
              Choose where direct HTTPS streams open when you tap Play. Synced across devices.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {DEFAULT_PLAYER_OPTIONS.map((option) => {
            const active = settings.defaultPlayer === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleDefaultPlayerChange(option.id, option.label)}
                className={`min-h-[44px] text-left p-3.5 rounded-md border transition ${
                  active
                    ? 'bg-[#1a1a1a] border-[#e50914] text-white'
                    : 'bg-[#0a0a0a] border-white/[0.08] text-neutral-300 hover:bg-[#1a1a1a] hover:border-white/20'
                }`}
              >
                <p className="text-xs font-bold text-white">{option.label}</p>
                <p className="text-[11px] text-neutral-400 mt-1 leading-snug">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Debrid Settings */}
      <section className="rounded-lg bg-[#141414] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#e50914]" />
          <div>
            <h2 className="text-base font-bold text-white">Debrid Provider</h2>
            <p className="text-xs text-neutral-400">
              Store your API key for quick addon setup and cached HTTPS stream filtering.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => setProvider('none')}
            className={`min-h-[44px] px-3 py-2.5 rounded-md text-xs font-semibold border transition ${
              provider === 'none'
                ? 'bg-[#1a1a1a] border-[#e50914] text-white'
                : 'bg-[#0a0a0a] border-white/[0.08] text-neutral-300 hover:bg-[#1a1a1a] hover:border-white/20'
            }`}
          >
            None
          </button>
          {DEBRID_PROVIDERS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProvider(p.id)}
              className={`min-h-[44px] px-3 py-2.5 rounded-md text-xs font-semibold border transition ${
                provider === p.id
                  ? 'bg-[#1a1a1a] border-[#e50914] text-white'
                  : 'bg-[#0a0a0a] border-white/[0.08] text-neutral-300 hover:bg-[#1a1a1a] hover:border-white/20'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {provider !== 'none' && (
          <div className="space-y-3 pt-1">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="debrid-key" className="text-xs font-semibold text-neutral-300">
                  {selectedInfo?.name} API Key
                </label>
                {selectedInfo && (
                  <a
                    href={selectedInfo.apiKeyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-neutral-300 hover:text-white underline underline-offset-2"
                  >
                    Get API key
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="relative">
                <input
                  id="debrid-key"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Paste your API token"
                  autoComplete="off"
                  className="w-full min-h-[44px] pl-4 pr-12 py-2.5 rounded-md bg-[#0a0a0a] border border-white/[0.08] text-base sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/30 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-md text-neutral-400 hover:text-white"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {selectedInfo && (
              <p className="text-[11px] text-neutral-400">{selectedInfo.description}</p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/[0.08]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-white">Default to Cached Only</p>
              <p className="text-[11px] text-neutral-400">
                Hide uncached raw torrents by default on detail pages
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={cachedOnlyDefault}
              onClick={() => setCachedOnlyDefault((v) => !v)}
              className="shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <span
                className={`relative block w-11 h-6 rounded-full transition-colors ${
                  cachedOnlyDefault ? 'bg-[#e50914]' : 'bg-[#242424]'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    cachedOnlyDefault ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label htmlFor="preferred-quality" className="text-xs font-semibold text-white">
              Preferred Quality
            </label>
            <select
              id="preferred-quality"
              value={preferredQuality}
              onChange={(e) =>
                setPreferredQuality(e.target.value as 'all' | '4K' | '1080p' | '720p')
              }
              className="min-h-[44px] px-3 py-2 rounded-md bg-[#0a0a0a] border border-white/[0.08] text-base sm:text-xs text-white focus:outline-none focus:border-white/30"
            >
              <option value="all" className="bg-[#141414]">All Qualities</option>
              <option value="4K" className="bg-[#141414]">4K / 2160p</option>
              <option value="1080p" className="bg-[#141414]">1080p</option>
              <option value="720p" className="bg-[#141414]">720p</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSaveDebrid}
            className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#e50914] hover:bg-[#f40612] text-xs font-semibold text-white transition"
          >
            <Save className="w-3.5 h-3.5" />
            Save Debrid Settings
          </button>
        </div>
      </section>

      {/* CORS Proxy Settings */}
      <section className="rounded-lg bg-[#141414] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <Globe className="w-5 h-5 text-neutral-300 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white">Cloudflare Worker CORS Proxy</h2>
            <p className="text-xs text-neutral-400 break-all">
              {envProxyUrl
                ? `Fallback proxy (env): ${envProxyUrl}`
                : 'No default proxy configured. Used only as fallback when direct fetch fails due to CORS.'}
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="proxy-url" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Custom Proxy URL Override
          </label>
          <input
            id="proxy-url"
            type="url"
            value={customProxyUrl}
            onChange={(e) => setCustomProxyUrl(e.target.value)}
            placeholder={envProxyUrl || 'https://streame-cors-proxy.your-subdomain.workers.dev'}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-md bg-[#0a0a0a] border border-white/[0.08] text-base sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/30"
          />
        </div>

        {proxyResult && (
          <div
            className={`flex items-start gap-2 rounded-md p-3 text-xs border ${
              proxyResult.ok
                ? 'bg-[#1a1a1a] border-white/20 text-white'
                : 'bg-[#1a1a1a] border-[#e50914]/40 text-neutral-200'
            }`}
          >
            {proxyResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-white" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#e50914]" />
            )}
            <span className="break-words min-w-0">{proxyResult.message}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={testingProxy}
            onClick={() => void handleTestProxy()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#242424] hover:bg-[#333333] text-xs font-semibold text-white transition disabled:opacity-60"
          >
            {testingProxy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Test Connection
          </button>
          <button
            type="button"
            onClick={handleSaveProxy}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#e50914] hover:bg-[#f40612] text-xs font-semibold text-white transition"
          >
            <Save className="w-3.5 h-3.5" />
            Save Proxy
          </button>
        </div>
      </section>

      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}
