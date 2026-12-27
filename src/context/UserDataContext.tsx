import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from './AuthContext';
import type {
  ContinueWatchingItem,
  DownloadItem,
  MediaType,
  WatchlistItem,
} from '../types/media';
import type { InstalledAddon } from '../types/addon';
import { DEFAULT_SETTINGS, type AppSettings } from '../types/settings';

const STORAGE_KEYS = {
  watchlist: 'streame_watchlist',
  continueWatching: 'streame_continue_watching',
  downloads: 'streame_downloads',
  addons: 'streame_addons',
  settings: 'streame_settings',
} as const;

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

interface UserDataContextValue {
  watchlist: WatchlistItem[];
  continueWatching: ContinueWatchingItem[];
  downloads: DownloadItem[];
  addons: InstalledAddon[];
  settings: AppSettings;
  syncStatus: SyncStatus;
  toggleWatchlist: (item: Omit<WatchlistItem, 'addedAt'>) => void;
  isInWatchlist: (type: MediaType, id: string) => boolean;
  saveProgress: (entry: Omit<ContinueWatchingItem, 'key' | 'updatedAt'>) => void;
  updateContinueWatching: (entry: Omit<ContinueWatchingItem, 'key' | 'updatedAt'>) => void;
  removeContinueWatching: (key: string) => void;
  getProgress: (
    type: MediaType,
    id: string,
    season?: number,
    episode?: number
  ) => ContinueWatchingItem | undefined;
  addDownload: (entry: Omit<DownloadItem, 'id' | 'downloadedAt'>) => DownloadItem;
  removeDownload: (id: string) => void;
  addAddon: (addon: InstalledAddon) => void;
  removeAddon: (id: string) => void;
  toggleAddon: (id: string) => void;
  updateSettings: (
    updater: Partial<AppSettings> | ((prev: AppSettings) => AppSettings)
  ) => void;
}

const UserDataContext = createContext<UserDataContextValue | null>(null);

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function sortContinueWatching(items: ContinueWatchingItem[]): ContinueWatchingItem[] {
  return [...items].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function sortDownloads(items: DownloadItem[]): DownloadItem[] {
  return [...items].sort((a, b) => (b.downloadedAt || 0) - (a.downloadedAt || 0));
}

function buildDownloadId(
  mediaType: MediaType,
  mediaId: string,
  streamUrl: string,
  season?: number,
  episode?: number
): string {
  const ep =
    mediaType === 'series' && typeof season === 'number' && typeof episode === 'number'
      ? `:s${season}e${episode}`
      : '';
  return `${mediaType}:${mediaId}${ep}::${streamUrl}`;
}

export function buildProgressKey(
  type: MediaType,
  id: string,
  season?: number,
  episode?: number
): string {
  if (type === 'series' && season !== undefined && episode !== undefined) {
    return `series:${id}:${season}:${episode}`;
  }
  return `${type}:${id}`;
}

export function UserDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() =>
    readLocal<WatchlistItem[]>(STORAGE_KEYS.watchlist, [])
  );
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>(() =>
    sortContinueWatching(readLocal<ContinueWatchingItem[]>(STORAGE_KEYS.continueWatching, []))
  );
  const [downloads, setDownloads] = useState<DownloadItem[]>(() =>
    sortDownloads(readLocal<DownloadItem[]>(STORAGE_KEYS.downloads, []))
  );
  const [addons, setAddons] = useState<InstalledAddon[]>(() =>
    readLocal<InstalledAddon[]>(STORAGE_KEYS.addons, [])
  );
  const [settings, setSettings] = useState<AppSettings>(() => {
    const stored = readLocal<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      debrid: {
        ...DEFAULT_SETTINGS.debrid,
        ...(stored.debrid ?? {}),
      },
    };
  });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');

  const watchlistRef = useRef(watchlist);
  const continueWatchingRef = useRef(continueWatching);
  const downloadsRef = useRef(downloads);
  const addonsRef = useRef(addons);
  const settingsRef = useRef(settings);

  watchlistRef.current = watchlist;
  continueWatchingRef.current = continueWatching;
  downloadsRef.current = downloads;
  addonsRef.current = addons;
  settingsRef.current = settings;

  const persistRemote = useCallback(
    async (
      docName: 'watchlist' | 'continueWatching' | 'downloads' | 'addons' | 'settings',
      payload: unknown
    ) => {
      if (!user || !db) return;
      setSyncStatus('syncing');
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'sync', docName),
          stripUndefined({ items: payload, updatedAt: Date.now() }),
          { merge: false }
        );
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    },
    [user]
  );

  useEffect(() => {
    if (!user || !db) {
      setSyncStatus('local');
      return;
    }

    setSyncStatus('syncing');
    const unsubs: Array<() => void> = [];
    const uid = user.uid;

    const subscribe = <T,>(
      docName: 'watchlist' | 'continueWatching' | 'downloads' | 'addons' | 'settings',
      localGetter: () => T,
      hasData: (val: T) => boolean,
      apply: (val: T) => void
    ) => {
      const ref = doc(db!, 'users', uid, 'sync', docName);
      const unsub = onSnapshot(
        ref,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as { items?: T };
            if (data.items !== undefined) {
              apply(data.items);
            }
            setSyncStatus('synced');
          } else {
            const current = localGetter();
            if (hasData(current)) {
              setDoc(ref, stripUndefined({ items: current, updatedAt: Date.now() })).catch(() => {
                setSyncStatus('error');
              });
            }
            setSyncStatus('synced');
          }
        },
        () => {
          setSyncStatus('error');
        }
      );
      unsubs.push(unsub);
    };

    subscribe<WatchlistItem[]>(
      'watchlist',
      () => watchlistRef.current,
      (v) => v.length > 0,
      (v) => {
        if (Array.isArray(v)) {
          setWatchlist(v);
          writeLocal(STORAGE_KEYS.watchlist, v);
        }
      }
    );

    subscribe<ContinueWatchingItem[]>(
      'continueWatching',
      () => continueWatchingRef.current,
      (v) => v.length > 0,
      (v) => {
        if (Array.isArray(v)) {
          const sorted = sortContinueWatching(v);
          continueWatchingRef.current = sorted;
          setContinueWatching(sorted);
          writeLocal(STORAGE_KEYS.continueWatching, sorted);
        }
      }
    );

    subscribe<DownloadItem[]>(
      'downloads',
      () => downloadsRef.current,
      (v) => v.length > 0,
      (v) => {
        if (Array.isArray(v)) {
          const sorted = sortDownloads(v);
          downloadsRef.current = sorted;
          setDownloads(sorted);
          writeLocal(STORAGE_KEYS.downloads, sorted);
        }
      }
    );

    subscribe<InstalledAddon[]>(
      'addons',
      () => addonsRef.current,
      (v) => v.length > 0,
      (v) => {
        if (Array.isArray(v)) {
          setAddons(v);
          writeLocal(STORAGE_KEYS.addons, v);
        }
      }
    );

    subscribe<AppSettings>(
      'settings',
      () => settingsRef.current,
      (v) =>
        v.debrid.provider !== 'none' ||
        Boolean(v.debrid.apiKey) ||
        Boolean(v.customProxyUrl) ||
        v.defaultPlayer !== 'inline',
      (v) => {
        if (v && typeof v === 'object') {
          const merged: AppSettings = {
            ...DEFAULT_SETTINGS,
            ...v,
            debrid: {
              ...DEFAULT_SETTINGS.debrid,
              ...(v.debrid ?? {}),
            },
          };
          setSettings(merged);
          writeLocal(STORAGE_KEYS.settings, merged);
        }
      }
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [user]);

  const toggleWatchlist = useCallback(
    (item: Omit<WatchlistItem, 'addedAt'>) => {
      setWatchlist((prev) => {
        const exists = prev.some((w) => w.type === item.type && w.id === item.id);
        const next = exists
          ? prev.filter((w) => !(w.type === item.type && w.id === item.id))
          : [{ ...item, addedAt: Date.now() }, ...prev];
        writeLocal(STORAGE_KEYS.watchlist, next);
        void persistRemote('watchlist', next);
        return next;
      });
    },
    [persistRemote]
  );

  const isInWatchlist = useCallback(
    (type: MediaType, id: string) =>
      watchlist.some((item) => item.type === type && item.id === id),
    [watchlist]
  );

  const updateContinueWatching = useCallback(
    (entry: Omit<ContinueWatchingItem, 'key' | 'updatedAt'>) => {
      if (!entry.id) return;
      const safeCurrentTime =
        Number.isFinite(entry.currentTime) && entry.currentTime >= 0 ? entry.currentTime : 0;
      const safeDuration =
        Number.isFinite(entry.duration) && entry.duration > 0 ? entry.duration : 0;
      const key = buildProgressKey(entry.type, entry.id, entry.season, entry.episode);
      const completed = safeDuration > 0 && safeCurrentTime / safeDuration >= 0.95;

      const filtered = continueWatchingRef.current.filter((item) => item.key !== key);
      const next = sortContinueWatching(
        completed
          ? filtered
          : [
              {
                ...entry,
                currentTime: safeCurrentTime,
                duration: safeDuration,
                key,
                updatedAt: Date.now(),
              },
              ...filtered,
            ]
      ).slice(0, 30);

      continueWatchingRef.current = next;
      setContinueWatching(next);
      writeLocal(STORAGE_KEYS.continueWatching, next);
      void persistRemote('continueWatching', next);
    },
    [persistRemote]
  );

  const removeContinueWatching = useCallback(
    (key: string) => {
      const next = sortContinueWatching(
        continueWatchingRef.current.filter((item) => item.key !== key)
      );
      continueWatchingRef.current = next;
      setContinueWatching(next);
      writeLocal(STORAGE_KEYS.continueWatching, next);
      void persistRemote('continueWatching', next);
    },
    [persistRemote]
  );

  const getProgress = useCallback(
    (type: MediaType, id: string, season?: number, episode?: number) => {
      const key = buildProgressKey(type, id, season, episode);
      return continueWatching.find((item) => item.key === key);
    },
    [continueWatching]
  );

  const addDownload = useCallback(
    (entry: Omit<DownloadItem, 'id' | 'downloadedAt'>): DownloadItem => {
      const id = buildDownloadId(
        entry.mediaType,
        entry.mediaId,
        entry.streamUrl,
        entry.season,
        entry.episode
      );
      const record: DownloadItem = {
        ...entry,
        id,
        downloadedAt: Date.now(),
      };
      const filtered = downloadsRef.current.filter((item) => item.id !== id);
      const next = sortDownloads([record, ...filtered]).slice(0, 100);
      downloadsRef.current = next;
      setDownloads(next);
      writeLocal(STORAGE_KEYS.downloads, next);
      void persistRemote('downloads', next);
      return record;
    },
    [persistRemote]
  );

  const removeDownload = useCallback(
    (id: string) => {
      const next = sortDownloads(downloadsRef.current.filter((item) => item.id !== id));
      downloadsRef.current = next;
      setDownloads(next);
      writeLocal(STORAGE_KEYS.downloads, next);
      void persistRemote('downloads', next);
    },
    [persistRemote]
  );

  const addAddon = useCallback(
    (addon: InstalledAddon) => {
      setAddons((prev) => {
        const filtered = prev.filter((a) => a.id !== addon.id && a.manifestUrl !== addon.manifestUrl);
        const next = [addon, ...filtered];
        writeLocal(STORAGE_KEYS.addons, next);
        void persistRemote('addons', next);
        return next;
      });
    },
    [persistRemote]
  );

  const removeAddon = useCallback(
    (id: string) => {
      setAddons((prev) => {
        const next = prev.filter((a) => a.id !== id);
        writeLocal(STORAGE_KEYS.addons, next);
        void persistRemote('addons', next);
        return next;
      });
    },
    [persistRemote]
  );

  const toggleAddon = useCallback(
    (id: string) => {
      setAddons((prev) => {
        const next = prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a));
        writeLocal(STORAGE_KEYS.addons, next);
        void persistRemote('addons', next);
        return next;
      });
    },
    [persistRemote]
  );

  const updateSettings = useCallback(
    (updater: Partial<AppSettings> | ((prev: AppSettings) => AppSettings)) => {
      setSettings((prev) => {
        const next =
          typeof updater === 'function'
            ? updater(prev)
            : {
                ...prev,
                ...updater,
                debrid: {
                  ...prev.debrid,
                  ...(updater.debrid ?? {}),
                },
              };
        writeLocal(STORAGE_KEYS.settings, next);
        void persistRemote('settings', next);
        return next;
      });
    },
    [persistRemote]
  );

  return (
    <UserDataContext.Provider
      value={{
        watchlist,
        continueWatching,
        downloads,
        addons,
        settings,
        syncStatus,
        toggleWatchlist,
        isInWatchlist,
        saveProgress: updateContinueWatching,
        updateContinueWatching,
        removeContinueWatching,
        getProgress,
        addDownload,
        removeDownload,
        addAddon,
        removeAddon,
        toggleAddon,
        updateSettings,
      }}
    >
      {children}
    </UserDataContext.Provider>
  );
}

export function useUserData(): UserDataContextValue {
  const ctx = useContext(UserDataContext);
  if (!ctx) throw new Error('useUserData must be used inside UserDataProvider');
  return ctx;
}
