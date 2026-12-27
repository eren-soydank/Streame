import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Airplay,
  Subtitles,
  Loader2,
  Copy,
  Check,
  Gauge,
  AlertTriangle,
  ExternalLink,
  X,
} from 'lucide-react';
import type { SubtitleTrack } from '../types/addon';
import { fetchSubtitleAsVttBlobUrl } from '../services/subtitles';
import { copyTextSafe, openInExternalPlayer } from '../services/externalPlayer';

interface WebKitVideoElement extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
  webkitShowPlaybackTargetPicker?: () => void;
}

interface VideoPlayerProps {
  src: string;
  title: string;
  subtitleLabel?: string;
  poster?: string;
  subtitles?: SubtitleTrack[];
  customProxyUrl?: string;
  resumeTime?: number;
  onBack: () => void;
  onProgress: (currentTime: number, duration: number) => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function enforceInlineVideoAttributes(video: HTMLVideoElement): void {
  video.playsInline = true;
  video.controls = false;
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', 'true');
  video.setAttribute('x-webkit-airplay', 'allow');
}

export function VideoPlayer({
  src,
  title,
  subtitleLabel,
  poster,
  subtitles = [],
  customProxyUrl,
  resumeTime = 0,
  onBack,
  onProgress,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const stallTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' } | null>(null);
  const hasSeekedResumeRef = useRef(false);
  const hasSavedStartRef = useRef(false);
  const lastSavedRef = useRef(0);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  const emitProgress = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return;
    const safeCurrent =
      Number.isFinite(video.currentTime) && video.currentTime >= 0 ? video.currentTime : 0;
    const safeDuration =
      Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    onProgressRef.current(safeCurrent, safeDuration);
  }, []);

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [supportsAirPlay, setSupportsAirPlay] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [openMenu, setOpenMenu] = useState<'none' | 'subtitles' | 'speed'>('none');

  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [subBlobUrl, setSubBlobUrl] = useState<string | null>(null);
  const [subLoading, setSubLoading] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);

  const [codecWarning, setCodecWarning] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      const video = videoRef.current;
      if (video && !video.paused && openMenu === 'none') {
        setShowControls(false);
      }
    }, 3500);
  }, [openMenu]);

  const clearStallTimer = useCallback(() => {
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }, []);

  const revealControls = useCallback(() => {
    setShowControls(true);
    scheduleHide();
  }, [scheduleHide]);

  // Enforce inline playback attributes synchronously before paint for iOS Safari / PWA
  useLayoutEffect(() => {
    const video = videoRef.current as WebKitVideoElement | null;
    if (!video) return;
    enforceInlineVideoAttributes(video);
    setSupportsAirPlay(typeof video.webkitShowPlaybackTargetPicker === 'function');
  }, []);

  // Initialize HLS or native source inline
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    enforceInlineVideoAttributes(video);
    clearStallTimer();
    hasSeekedResumeRef.current = false;
    hasSavedStartRef.current = false;
    setCodecWarning(null);
    setBuffering(true);

    const isHls = /\.m3u8(\?|$)/i.test(src);
    let hls: Hls | null = null;

    if (isHls && !video.canPlayType('application/vnd.apple.mpegurl') && Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setCodecWarning('Codec not supported in browser — Copy stream URL');
          setBuffering(false);
        }
      });
    } else {
      video.src = src;
      video.load();
    }

    video.play().catch(() => {
      setPlaying(false);
      setBuffering(false);
    });

    return () => {
      clearStallTimer();
      if (hls) {
        hls.destroy();
      }
      if (video.currentTime > 0) {
        emitProgress(video);
      }
    };
  }, [src, emitProgress, clearStallTimer]);

  // Periodic save every 15s + visibilitychange
  useEffect(() => {
    const interval = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.paused || video.currentTime <= 0) return;
      if (Math.abs(video.currentTime - lastSavedRef.current) >= 1) {
        lastSavedRef.current = video.currentTime;
        emitProgress(video);
      }
    }, 15000);

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        const video = videoRef.current;
        if (video && video.currentTime > 0) {
          emitProgress(video);
        }
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [emitProgress]);

  // Media Session API for iOS lock screen controls
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist: subtitleLabel || 'Streame',
        artwork: poster ? [{ src: poster, sizes: '512x512', type: 'image/jpeg' }] : [],
      });

      navigator.mediaSession.setActionHandler('play', () => {
        void videoRef.current?.play();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        videoRef.current?.pause();
      });
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        const video = videoRef.current;
        if (!video) return;
        video.currentTime = Math.max(0, video.currentTime - (details.seekOffset ?? 10));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const video = videoRef.current;
        if (!video) return;
        video.currentTime = Math.min(video.duration || 0, video.currentTime + (details.seekOffset ?? 10));
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        const video = videoRef.current;
        if (!video || typeof details.seekTime !== 'number') return;
        video.currentTime = details.seekTime;
      });
    } catch {
      // Media Session unsupported or blocked
    }
  }, [title, subtitleLabel, poster]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Clean up subtitle blob URLs
  useEffect(() => {
    return () => {
      if (subBlobUrl) URL.revokeObjectURL(subBlobUrl);
    };
  }, [subBlobUrl]);

  // Detect silent codec failure (audio plays with videoWidth === 0)
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      const video = videoRef.current;
      if (video && !video.paused && video.readyState >= 2 && video.videoWidth === 0) {
        setCodecWarning('Codec not supported in browser — Copy stream URL');
      }
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [playing]);

  const selectSubtitle = async (track: SubtitleTrack | null) => {
    setOpenMenu('none');
    setSubError(null);
    if (!track) {
      setSelectedSubId(null);
      if (subBlobUrl) URL.revokeObjectURL(subBlobUrl);
      setSubBlobUrl(null);
      return;
    }

    setSelectedSubId(track.id);
    setSubLoading(true);
    try {
      const blobUrl = await fetchSubtitleAsVttBlobUrl(track.url, customProxyUrl);
      setSubBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return blobUrl;
      });
    } catch {
      setSubError('Could not load subtitle track.');
      setSelectedSubId(null);
    } finally {
      setSubLoading(false);
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const tracks = video.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      tracks[i].mode = subBlobUrl ? 'showing' : 'hidden';
    }
  }, [subBlobUrl]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    enforceInlineVideoAttributes(video);
    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
    revealControls();
  };

  const skip = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    const next = Math.max(0, Math.min(video.duration || 0, video.currentTime + delta));
    video.currentTime = next;
    setCurrentTime(next);
    revealControls();
  };

  const handleSurfaceClick = (e: PointerEvent<HTMLDivElement>) => {
    if (openMenu !== 'none') {
      setOpenMenu('none');
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const now = Date.now();
    const side: 'left' | 'right' = xRatio < 0.5 ? 'left' : 'right';

    if (
      lastTapRef.current &&
      now - lastTapRef.current.time < 280 &&
      lastTapRef.current.side === side &&
      (xRatio < 0.35 || xRatio > 0.65)
    ) {
      skip(side === 'left' ? -10 : 10);
      lastTapRef.current = null;
      return;
    }

    lastTapRef.current = { time: now, side };
    setShowControls((prev) => {
      const next = !prev;
      if (next) scheduleHide();
      return next;
    });
  };

  const toggleFullscreen = async () => {
    const container = containerRef.current;
    const video = videoRef.current as WebKitVideoElement | null;
    if (!container || !video) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (container.requestFullscreen) {
        await container.requestFullscreen();
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } catch {
      if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    }
  };

  const triggerAirPlay = () => {
    const video = videoRef.current as WebKitVideoElement | null;
    if (!video?.webkitShowPlaybackTargetPicker) return;
    try {
      video.webkitShowPlaybackTargetPicker();
    } catch {
      // AirPlay picker unavailable
    }
  };

  const handleSpeedChange = (nextSpeed: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = nextSpeed;
    setSpeed(nextSpeed);
    setOpenMenu('none');
    revealControls();
  };

  const handleCopyUrl = async () => {
    const ok = await copyTextSafe(src);
    if (ok) {
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-[100dvh] bg-black overflow-hidden select-none text-white"
    >
      <video
        ref={videoRef}
        playsInline
        controls={false}
        disableRemotePlayback={false}
        poster={poster}
        className="w-full h-full object-contain bg-black pointer-events-none"
        onPlay={(e) => {
          setPlaying(true);
          scheduleHide();
          if (!hasSavedStartRef.current) {
            hasSavedStartRef.current = true;
            emitProgress(e.currentTarget);
          }
        }}
        onPause={(e) => {
          clearStallTimer();
          setPlaying(false);
          setShowControls(true);
          if (e.currentTarget.currentTime > 0) {
            emitProgress(e.currentTarget);
          }
        }}
        onWaiting={() => setBuffering(true)}
        onStalled={(e) => {
          const video = e.currentTarget;
          setBuffering(true);
          clearStallTimer();
          if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
            setBuffering(false);
            setPlaying(false);
            setShowControls(true);
            setCodecWarning('Stream unavailable in browser — open in Outplayer, VLC, or copy URL');
            return;
          }
          stallTimerRef.current = window.setTimeout(() => {
            const current = videoRef.current;
            if (!current || current.paused) return;
            setBuffering(false);
            setShowControls(true);
            setCodecWarning(
              'Playback stalled or codec not supported — open in Outplayer, VLC, or copy URL'
            );
          }, 8000);
        }}
        onPlaying={(e) => {
          clearStallTimer();
          setBuffering(false);
          if (!hasSavedStartRef.current) {
            hasSavedStartRef.current = true;
            emitProgress(e.currentTarget);
          }
        }}
        onCanPlay={() => {
          clearStallTimer();
          setBuffering(false);
        }}
        onLoadedMetadata={(e) => {
          const video = e.currentTarget;
          const dur = video.duration || 0;
          setDuration(dur);
          if (!hasSeekedResumeRef.current && resumeTime > 5 && dur > 0 && resumeTime / dur < 0.95) {
            video.currentTime = resumeTime;
            setCurrentTime(resumeTime);
          }
          hasSeekedResumeRef.current = true;
        }}
        onTimeUpdate={(e) => {
          clearStallTimer();
          const video = e.currentTarget;
          setCurrentTime(video.currentTime);
          if (video.buffered.length > 0) {
            setBufferedEnd(video.buffered.end(video.buffered.length - 1));
          }
        }}
        onEnded={(e) => {
          clearStallTimer();
          const video = e.currentTarget;
          setPlaying(false);
          setShowControls(true);
          const safeDuration =
            Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
          onProgressRef.current(safeDuration || video.currentTime || 0, safeDuration);
        }}
        onError={() => {
          clearStallTimer();
          setBuffering(false);
          setPlaying(false);
          setShowControls(true);
          setCodecWarning('Codec not supported in browser — open in Outplayer, VLC, or copy URL');
        }}
      >
        {subBlobUrl && (
          <track
            kind="subtitles"
            src={subBlobUrl}
            label={subtitles.find((s) => s.id === selectedSubId)?.label || 'Subtitles'}
            srcLang={subtitles.find((s) => s.id === selectedSubId)?.lang || 'en'}
            default
          />
        )}
      </video>

      {/* Tap / Double-Tap Surface (keeps all interaction inside custom controls) */}
      <div
        className="absolute inset-0 z-10"
        onPointerUp={handleSurfaceClick}
      />

      {/* Buffering Spinner */}
      {buffering && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <Loader2 className="w-11 h-11 sm:w-12 sm:h-12 text-[#e50914] animate-spin drop-shadow" />
        </div>
      )}

      {/* Codec Failure Banner */}
      {codecWarning && (
        <div className="absolute top-[calc(4.5rem+env(safe-area-inset-top,0px))] left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-2rem)] sm:w-max sm:max-w-xl flex flex-col gap-2.5 px-4 py-3 rounded-lg bg-[#141414]/95 border border-white/[0.12] backdrop-blur-xl shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <AlertTriangle className="w-4 h-4 text-[#e50914] shrink-0" />
              <span className="text-xs text-neutral-200 leading-snug">{codecWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => setCodecWarning(null)}
              aria-label="Dismiss warning"
              className="w-8 h-8 -mr-1 -mt-1 shrink-0 flex items-center justify-center rounded-md text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                emitProgress(videoRef.current);
                openInExternalPlayer('outplayer', src);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-neutral-200 text-xs font-semibold text-black transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Outplayer
            </button>
            <button
              type="button"
              onClick={() => {
                emitProgress(videoRef.current);
                openInExternalPlayer('vlc', src);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#242424] hover:bg-[#333333] border border-white/[0.1] text-xs font-semibold text-white transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              VLC
            </button>
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.1] text-xs font-semibold text-neutral-200 transition"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUrl ? 'Copied' : 'Copy URL'}
            </button>
          </div>
        </div>
      )}

      {/* Custom Controls Overlay */}
      <div
        className={`pointer-events-none absolute inset-0 z-30 flex flex-col justify-between transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Top Bar */}
        <div className="pointer-events-auto pt-safe pl-safe pr-safe bg-gradient-to-b from-black/85 via-black/45 to-transparent">
          <div className="px-3 sm:px-6 pt-2.5 pb-6 [@media(max-height:500px)]:pt-1.5 [@media(max-height:500px)]:pb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold truncate">{title}</h1>
                {subtitleLabel && (
                  <p className="text-[11px] sm:text-xs text-slate-300 truncate">{subtitleLabel}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'subtitles' ? 'none' : 'subtitles'))}
                aria-label="Subtitles"
                className={`w-11 h-11 flex items-center justify-center rounded-full backdrop-blur-md transition ${
                  selectedSubId ? 'bg-[#e50914]/85 text-white' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                {subLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Subtitles className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'speed' ? 'none' : 'speed'))}
                aria-label="Playback speed"
                className="min-h-[44px] inline-flex items-center gap-1 px-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-xs font-semibold transition"
              >
                <Gauge className="w-4 h-4" />
                <span>{speed}x</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                aria-label="Copy stream URL"
                className="w-11 h-11 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition"
              >
                {copiedUrl ? (
                  <Check className="w-5 h-5 text-white" />
                ) : (
                  <Copy className="w-5 h-5" />
                )}
              </button>

              {openMenu === 'subtitles' && (
                <div className="absolute right-0 top-13 w-[min(16rem,calc(100vw-2rem))] max-h-[min(58dvh,18rem)] overflow-y-auto rounded-lg bg-[#141414]/95 border border-white/[0.12] backdrop-blur-xl shadow-2xl p-2 space-y-1">
                  <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    Subtitles
                  </p>
                  {subError && (
                    <p className="px-2.5 py-1 text-[11px] text-neutral-200">{subError}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => void selectSubtitle(null)}
                    className={`w-full min-h-[40px] text-left px-3 py-2 rounded-md text-xs font-medium transition ${
                      !selectedSubId ? 'bg-[#e50914] text-white' : 'text-neutral-200 hover:bg-[#242424]'
                    }`}
                  >
                    Off
                  </button>
                  {subtitles.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-neutral-400">
                      No subtitle tracks available. Install OpenSubtitles v3 in Addons.
                    </p>
                  ) : (
                    subtitles.slice(0, 30).map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => void selectSubtitle(track)}
                        className={`w-full min-h-[40px] text-left px-3 py-2 rounded-md text-xs font-medium flex items-center justify-between gap-2 transition ${
                          selectedSubId === track.id
                            ? 'bg-[#e50914] text-white'
                            : 'text-neutral-200 hover:bg-[#242424]'
                        }`}
                      >
                        <span className="truncate">{track.label}</span>
                        {track.addonName && (
                          <span className="text-[10px] opacity-70 truncate shrink-0">
                            {track.addonName}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}

              {openMenu === 'speed' && (
                <div className="absolute right-0 top-13 w-36 max-h-[min(58dvh,18rem)] overflow-y-auto rounded-lg bg-[#141414]/95 border border-white/[0.12] backdrop-blur-xl shadow-2xl p-2 space-y-1">
                  <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    Speed
                  </p>
                  {SPEEDS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleSpeedChange(s)}
                      className={`w-full min-h-[40px] text-left px-3 py-2 rounded-md text-xs font-semibold transition ${
                        speed === s ? 'bg-[#e50914] text-white' : 'text-neutral-200 hover:bg-[#242424]'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center Playback Buttons */}
        <div className="pointer-events-auto flex items-center justify-center gap-6 sm:gap-12 [@media(max-height:500px)]:gap-8">
          <button
            type="button"
            onClick={() => skip(-10)}
            aria-label="Rewind 10 seconds"
            className="w-13 h-13 sm:w-14 sm:h-14 [@media(max-height:500px)]:w-12 [@media(max-height:500px)]:h-12 flex items-center justify-center rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md active:scale-90 transition"
          >
            <RotateCcw className="w-6 h-6 sm:w-7 sm:h-7" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause' : 'Play'}
            className="w-16 h-16 sm:w-20 sm:h-20 [@media(max-height:500px)]:w-14 [@media(max-height:500px)]:h-14 rounded-full bg-white hover:bg-neutral-200 text-black flex items-center justify-center shadow-2xl shadow-black/70 active:scale-95 transition"
          >
            {playing ? (
              <Pause className="w-8 h-8 sm:w-9 sm:h-9 [@media(max-height:500px)]:w-7 [@media(max-height:500px)]:h-7 fill-black" />
            ) : (
              <Play className="w-8 h-8 sm:w-9 sm:h-9 [@media(max-height:500px)]:w-7 [@media(max-height:500px)]:h-7 fill-black ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => skip(10)}
            aria-label="Forward 10 seconds"
            className="w-13 h-13 sm:w-14 sm:h-14 [@media(max-height:500px)]:w-12 [@media(max-height:500px)]:h-12 flex items-center justify-center rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md active:scale-90 transition"
          >
            <RotateCw className="w-6 h-6 sm:w-7 sm:h-7" />
          </button>
        </div>

        {/* Bottom Scrubber Bar */}
        <div className="pointer-events-auto pb-safe pl-safe pr-safe bg-gradient-to-t from-black/90 via-black/50 to-transparent">
          <div className="px-3 sm:px-6 pt-6 pb-3 [@media(max-height:500px)]:pt-3 [@media(max-height:500px)]:pb-1.5">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span className="text-[11px] sm:text-xs font-mono text-slate-200 w-11 sm:w-12 text-right shrink-0">
                {formatTime(currentTime)}
              </span>

              <div className="relative flex-1 h-11 flex items-center">
                <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full bg-white/40 transition-all"
                    style={{ width: `${bufferedPct}%` }}
                  />
                </div>
                <div
                  className="absolute left-0 h-1.5 rounded-full bg-[#e50914] pointer-events-none"
                  style={{ width: `${progressPct}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  step={0.5}
                  value={currentTime}
                  aria-label="Seek"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    const video = videoRef.current;
                    if (video) video.currentTime = val;
                    setCurrentTime(val);
                    revealControls();
                  }}
                  className="relative w-full h-11 opacity-0 cursor-pointer"
                />
                <div
                  className="pointer-events-none absolute w-4 h-4 -ml-2 rounded-full bg-[#e50914] ring-2 ring-white shadow"
                  style={{ left: `${progressPct}%` }}
                />
              </div>

              <span className="text-[11px] sm:text-xs font-mono text-slate-300 w-11 sm:w-12 shrink-0">
                {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const video = videoRef.current;
                    if (!video) return;
                    video.muted = !video.muted;
                    setMuted(video.muted);
                  }}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10 transition"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  aria-label="Volume"
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    const video = videoRef.current;
                    if (!video) return;
                    video.volume = v;
                    video.muted = v === 0;
                    setVolume(v);
                    setMuted(v === 0);
                  }}
                  className="hidden sm:block w-24 accent-[#e50914]"
                />
              </div>

              <div className="flex items-center gap-1">
                {supportsAirPlay && (
                  <button
                    type="button"
                    onClick={triggerAirPlay}
                    aria-label="AirPlay"
                    title="AirPlay"
                    className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10 transition"
                  >
                    <Airplay className="w-5 h-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-white/10 transition"
                >
                  {isFullscreen ? (
                    <Minimize className="w-5 h-5" />
                  ) : (
                    <Maximize className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
