import { useState, type FormEvent } from 'react';
import {
  Plus,
  Trash2,
  Puzzle,
  Loader2,
  AlertCircle,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUserData } from '../context/UserDataContext';
import { fetchAddonManifest, getResourceName } from '../services/addons';
import { buildTorrentioDebridUrl, getDebridProviderInfo } from '../services/debrid';
import { getActiveProxyUrl } from '../services/proxy';
import { Toast } from '../components/Toast';

const OPENSUBTITLES_URL = 'https://opensubtitles-v3.strem.io/manifest.json';

export function AddonsPage() {
  const { addons, addAddon, removeAddon, toggleAddon, settings } = useUserData();
  const [urlInput, setUrlInput] = useState('');
  const [installing, setInstalling] = useState(false);
  const [installingPreset, setInstallingPreset] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' | 'info' } | null>(null);

  const activeProxy = getActiveProxyUrl(settings.customProxyUrl);
  const debridInfo = getDebridProviderInfo(settings.debrid.provider);
  const generatedTorrentioUrl = buildTorrentioDebridUrl(
    settings.debrid.provider,
    settings.debrid.apiKey
  );

  const installFromUrl = async (rawUrl: string, presetKey?: string) => {
    setError(null);
    if (presetKey) setInstallingPreset(presetKey);
    else setInstalling(true);

    try {
      const addon = await fetchAddonManifest(rawUrl, settings.customProxyUrl);
      addAddon(addon);
      if (!presetKey) setUrlInput('');
      setToast({ message: `Installed ${addon.manifest.name}`, variant: 'success' });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to install addon. Check the manifest URL and CORS proxy.';
      setError(message);
    } finally {
      setInstalling(false);
      setInstallingPreset(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    void installFromUrl(urlInput);
  };

  const handleCopyGenerated = async () => {
    if (!generatedTorrentioUrl) return;
    try {
      await navigator.clipboard.writeText(generatedTorrentioUrl);
      setCopiedUrl(true);
      setToast({ message: 'Copied configured manifest URL', variant: 'success' });
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setToast({ message: 'Unable to copy URL', variant: 'error' });
    }
  };

  const hasOpenSubtitles = addons.some((a) =>
    a.manifestUrl.toLowerCase().includes('opensubtitles-v3.strem.io')
  );

  return (
    <div className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))] md:pt-24 px-4 md:px-8 max-w-4xl mx-auto pb-10 space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Addons</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Install Stremio-compatible stream, catalog, and subtitle addons.
        </p>
      </div>

      {!activeProxy && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-4 text-xs sm:text-sm text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            No CORS proxy URL is set. Addons are fetched directly first, and a Cloudflare Worker proxy is only used as a fallback if an addon blocks CORS.
          </span>
          <Link
            to="/settings"
            className="shrink-0 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 font-semibold text-xs transition"
          >
            Configure Proxy
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#1c1c24] border border-white/[0.07] p-4 sm:p-5 space-y-3"
      >
        <label htmlFor="addon-url" className="block text-sm font-semibold text-white">
          Install Addon from Manifest URL
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="addon-url"
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example-addon.com/manifest.json"
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#121218] border border-white/10 text-base sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e50914]/70"
          />
          <button
            type="submit"
            disabled={installing || !urlInput.trim()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#e50914] hover:bg-[#f6121d] disabled:opacity-50 text-white text-sm font-semibold transition shrink-0"
          >
            {installing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Install
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}
      </form>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
          Quick Install
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#1c1c24] border border-white/[0.06] p-4 flex flex-col justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">OpenSubtitles v3</h3>
              <p className="text-xs text-slate-400 mt-1">
                Multi-language SRT subtitles automatically converted to WebVTT inside the player.
              </p>
            </div>
            <button
              type="button"
              disabled={hasOpenSubtitles || installingPreset === 'opensubtitles'}
              onClick={() => void installFromUrl(OPENSUBTITLES_URL, 'opensubtitles')}
              className={`w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                hasOpenSubtitles
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {installingPreset === 'opensubtitles' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : hasOpenSubtitles ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {hasOpenSubtitles ? 'Installed' : 'Install OpenSubtitles v3'}
            </button>
          </div>

          <div className="rounded-2xl bg-[#1c1c24] border border-white/[0.06] p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#e50914]" />
                <h3 className="text-sm font-semibold text-white">
                  {debridInfo ? `Torrentio (${debridInfo.shortCode})` : 'Debrid Stream Addon'}
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {debridInfo && generatedTorrentioUrl
                  ? `Ready to generate a configured manifest using your saved ${debridInfo.name} key.`
                  : 'Add your Debrid API key in Settings to generate a ready-to-install Torrentio URL.'}
              </p>
            </div>
            {generatedTorrentioUrl ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={installingPreset === 'torrentio-debrid'}
                  onClick={() => void installFromUrl(generatedTorrentioUrl, 'torrentio-debrid')}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#e50914] hover:bg-[#f6121d] text-white text-xs font-semibold transition"
                >
                  {installingPreset === 'torrentio-debrid' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Install
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyGenerated()}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
                  aria-label="Copy generated manifest URL"
                >
                  {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            ) : (
              <Link
                to="/settings"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
              >
                Configure Debrid in Settings
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
            Installed ({addons.length})
          </h2>
        </div>

        {addons.length === 0 ? (
          <div className="rounded-2xl bg-[#1c1c24]/60 border border-dashed border-white/10 p-10 text-center">
            <Puzzle className="w-8 h-8 text-slate-500 mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-white">No addons installed yet</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Paste a Stremio addon manifest URL above (e.g. Torrentio, MediaFusion, Comet, or OpenSubtitles).
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {addons.map((addon) => {
              const resourceNames = Array.from(
                new Set(addon.manifest.resources.map((r) => getResourceName(r)))
              );
              return (
                <div
                  key={addon.id}
                  className={`rounded-2xl bg-[#1c1c24] border p-4 transition ${
                    addon.enabled ? 'border-white/[0.08]' : 'border-white/[0.04] opacity-65'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-[#121218] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                      {addon.manifest.logo ? (
                        <img
                          src={addon.manifest.logo}
                          alt={addon.manifest.name}
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <Puzzle className="w-5 h-5 text-slate-400" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-white truncate">
                          {addon.manifest.name}
                        </h3>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                          v{addon.manifest.version}
                        </span>
                      </div>

                      {addon.manifest.description && (
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                          {addon.manifest.description}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {resourceNames.map((res) => (
                          <span
                            key={res}
                            className="px-2 py-0.5 rounded-md bg-[#e50914]/15 text-[#ff6b72] text-[10px] font-semibold uppercase tracking-wide"
                          >
                            {res}
                          </span>
                        ))}
                        {addon.manifest.types.slice(0, 4).map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-md bg-white/[0.06] text-slate-300 text-[10px] font-medium capitalize"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={addon.enabled}
                        aria-label={`Toggle ${addon.manifest.name}`}
                        onClick={() => toggleAddon(addon.id)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center"
                      >
                        <span
                          className={`relative block w-11 h-6 rounded-full transition-colors ${
                            addon.enabled ? 'bg-[#e50914]' : 'bg-white/15'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                              addon.enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          removeAddon(addon.id);
                          setToast({ message: `Removed ${addon.manifest.name}`, variant: 'info' });
                        }}
                        aria-label={`Delete ${addon.manifest.name}`}
                        className="w-11 h-11 flex items-center justify-center rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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
