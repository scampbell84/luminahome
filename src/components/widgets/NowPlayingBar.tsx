import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Music, Pause, Play, SkipBack, SkipForward } from 'lucide-react';

export interface NowPlayingState {
  available: boolean;
  isPlaying: boolean;
  state: 'playing' | 'paused' | 'idle' | 'off';
  playerId: string | null;
  playerName: string | null;
  title: string | null;
  artist: string | null;
  album: string | null;
  artworkUrl: string | null;
  duration: number | null;
  elapsed: number | null;
  volumeLevel: number | null;
}

interface NowPlayingBarProps {
  enabled?: boolean;
  hasNewsTicker?: boolean;
  onOpenMusicAssistant?: () => void;
}

export const NowPlayingBar: React.FC<NowPlayingBarProps> = ({
  enabled = true,
  hasNewsTicker = false,
  onOpenMusicAssistant,
}) => {
  const [track, setTrack] = useState<NowPlayingState | null>(null);
  const [artworkError, setArtworkError] = useState<boolean>(false);
  const [sendingCmd, setSendingCmd] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const pollNowPlaying = useCallback(async () => {
    try {
      const res = await fetch('/api/music-assistant/now-playing', {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data: NowPlayingState = await res.json();
        setTrack(data);
        setArtworkError(false);
        return data.available ? 5000 : 20000;
      }
    } catch {
      // Quietly back off if server or Music Assistant is offline
    }
    return 20000;
  }, []);

  useEffect(() => {
    if (!enabled) {
      setTrack(null);
      return;
    }

    let cancelled = false;
    const loop = async () => {
      const nextDelay = await pollNowPlaying();
      if (!cancelled) {
        timerRef.current = window.setTimeout(loop, nextDelay);
      }
    };

    loop();
    return () => {
      cancelled = true;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [enabled, pollNowPlaying]);

  const sendCommand = async (command: 'play_pause' | 'next' | 'previous') => {
    if (!track?.playerId || sendingCmd) return;
    setSendingCmd(command);
    try {
      await fetch('/api/music-assistant/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: track.playerId, command }),
      });
      window.setTimeout(() => {
        void pollNowPlaying();
      }, 350);
    } catch {
      // Ignore transient playback command errors
    } finally {
      window.setTimeout(() => setSendingCmd(null), 350);
    }
  };

  // Appear ONLY when music is actively playing (keeps Home screen minimal & hands-off)
  if (!enabled || !track || !track.isPlaying || !track.title) {
    return null;
  }

  const bottomOffsetClass = hasNewsTicker
    ? 'bottom-[94px] md:bottom-[100px]'
    : 'bottom-[62px] md:bottom-[68px]';

  return (
    <div
      className={`fixed ${bottomOffsetClass} left-1/2 -translate-x-1/2 z-30 w-[min(560px,calc(100vw-32px))] pointer-events-auto animate-in fade-in slide-in-from-bottom-3 duration-300`}
    >
      <div className="flex items-center gap-3 px-3 py-2 rounded-2xl bg-slate-950/75 backdrop-blur-2xl border border-white/15 shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
        {/* Tap Artwork + Track Metadata to Open Full Music Assistant */}
        <button
          type="button"
          onClick={onOpenMusicAssistant}
          className="flex items-center gap-3 min-w-0 flex-1 text-left group cursor-pointer rounded-xl focus:outline-none"
          title="Open Music Assistant"
        >
          <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-emerald-500/15 border border-white/10 shrink-0 flex items-center justify-center">
            {track.artworkUrl && !artworkError ? (
              <img
                src={track.artworkUrl}
                alt={track.title}
                onError={() => setArtworkError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Music className="w-5 h-5 text-emerald-300" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                <span className="w-[2.5px] h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="w-[2.5px] h-3 bg-emerald-300 rounded-full animate-pulse [animation-delay:150ms]" />
                <span className="w-[2.5px] h-1.5 bg-emerald-400 rounded-full animate-pulse [animation-delay:300ms]" />
              </span>
              <p className="text-sm font-semibold text-white truncate group-hover:text-emerald-200 transition-colors">
                {track.title}
              </p>
            </div>
            <p className="text-xs text-slate-300/85 truncate mt-0.5">
              {track.artist || track.album || 'Playing'}
              {track.playerName ? (
                <span className="text-slate-400"> · {track.playerName}</span>
              ) : null}
            </p>
          </div>
        </button>

        {/* Minimal Tactile Playback Controls */}
        <div className="flex items-center gap-1 shrink-0 pl-1 border-l border-white/10">
          <button
            type="button"
            onClick={() => sendCommand('previous')}
            disabled={sendingCmd !== null}
            aria-label="Previous track"
            title="Previous track"
            className="w-9 h-9 rounded-xl text-white/75 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all active:scale-90 cursor-pointer disabled:opacity-50"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => sendCommand('play_pause')}
            disabled={sendingCmd !== null}
            aria-label={track.isPlaying ? 'Pause' : 'Play'}
            title={track.isPlaying ? 'Pause' : 'Play'}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-all active:scale-90 cursor-pointer disabled:opacity-50"
          >
            {track.isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => sendCommand('next')}
            disabled={sendingCmd !== null}
            aria-label="Next track"
            title="Next track"
            className="w-9 h-9 rounded-xl text-white/75 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all active:scale-90 cursor-pointer disabled:opacity-50"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
