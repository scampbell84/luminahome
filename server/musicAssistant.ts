export interface MusicAssistantNowPlaying {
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
  authRequired?: boolean;
  error?: string;
}

export type MusicAssistantCommand =
  | 'play_pause'
  | 'next'
  | 'previous'
  | 'volume_up'
  | 'volume_down';

export const ALLOWED_MA_COMMANDS: ReadonlySet<MusicAssistantCommand> = new Set([
  'play_pause',
  'next',
  'previous',
  'volume_up',
  'volume_down',
]);

function normalizeBaseUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL((rawUrl || '').trim());
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) {
      return null;
    }
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

async function callMaRpc(
  baseUrl: string,
  command: string,
  args: Record<string, unknown> = {},
  token?: string
): Promise<{ ok: boolean; status: number; result?: any; error?: string }> {
  const safeBase = normalizeBaseUrl(baseUrl);
  if (!safeBase) {
    return { ok: false, status: 400, error: 'Invalid Music Assistant URL' };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (token && token.trim()) {
    headers['Authorization'] = `Bearer ${token.trim()}`;
  }

  try {
    const res = await fetch(`${safeBase}/api`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message_id: `lumina-${Date.now()}`,
        command,
        args,
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (res.status === 401 || res.status === 403) {
      return { ok: false, status: res.status, error: 'Authentication required' };
    }

    if (!res.ok) {
      return { ok: false, status: res.status, error: `HTTP ${res.status}` };
    }

    const data = await res.json();
    if (data && typeof data === 'object' && 'error_code' in data) {
      return {
        ok: false,
        status: 500,
        error: String(data.details || data.error_code || 'Music Assistant error'),
      };
    }

    const result = data && typeof data === 'object' && 'result' in data ? data.result : data;
    return { ok: true, status: res.status, result };
  } catch (err: any) {
    return {
      ok: false,
      status: 503,
      error: err?.name === 'TimeoutError' ? 'Connection timed out' : 'Music Assistant unreachable',
    };
  }
}

function extractImageProxyUrl(rawImage: any): string | null {
  if (!rawImage) return null;

  let pathStr = '';
  if (typeof rawImage === 'string') {
    pathStr = rawImage.trim();
  } else if (typeof rawImage === 'object') {
    if (typeof rawImage.path === 'string') {
      pathStr = rawImage.path.trim();
    } else if (typeof rawImage.url === 'string') {
      pathStr = rawImage.url.trim();
    }
  }

  if (!pathStr) return null;

  // Route through our server-side artwork proxy (avoiding mixed-content & CORS)
  if (/^https?:\/\//i.test(pathStr) || pathStr.startsWith('/')) {
    return `/api/music-assistant/artwork?src=${encodeURIComponent(pathStr)}`;
  }

  // Music Assistant imageproxy paths for provider images
  if (typeof rawImage === 'object' && rawImage.provider && rawImage.path) {
    const proxyPath = `/imageproxy?path=${encodeURIComponent(String(rawImage.path))}&provider=${encodeURIComponent(String(rawImage.provider))}&size=256`;
    return `/api/music-assistant/artwork?src=${encodeURIComponent(proxyPath)}`;
  }

  return null;
}

function extractTrackFields(mediaItem: any, currentMedia: any) {
  const title =
    (typeof currentMedia?.title === 'string' && currentMedia.title.trim()) ||
    (typeof mediaItem?.name === 'string' && mediaItem.name.trim()) ||
    (typeof mediaItem?.title === 'string' && mediaItem.title.trim()) ||
    null;

  let artist: string | null = null;
  if (typeof currentMedia?.artist === 'string' && currentMedia.artist.trim()) {
    artist = currentMedia.artist.trim();
  } else if (Array.isArray(mediaItem?.artists) && mediaItem.artists.length > 0) {
    artist = mediaItem.artists
      .map((a: any) => (typeof a === 'string' ? a : a?.name))
      .filter(Boolean)
      .join(', ');
  } else if (typeof mediaItem?.artist_str === 'string' && mediaItem.artist_str.trim()) {
    artist = mediaItem.artist_str.trim();
  }

  let album: string | null = null;
  if (typeof currentMedia?.album === 'string' && currentMedia.album.trim()) {
    album = currentMedia.album.trim();
  } else if (typeof mediaItem?.album?.name === 'string' && mediaItem.album.name.trim()) {
    album = mediaItem.album.name.trim();
  } else if (typeof mediaItem?.album === 'string' && mediaItem.album.trim()) {
    album = mediaItem.album.trim();
  }

  const rawImage =
    currentMedia?.image_url ||
    mediaItem?.image ||
    (Array.isArray(mediaItem?.metadata?.images) ? mediaItem.metadata.images[0] : null) ||
    mediaItem?.album?.image ||
    null;

  const artworkUrl = extractImageProxyUrl(rawImage);

  const duration =
    typeof currentMedia?.duration === 'number'
      ? currentMedia.duration
      : typeof mediaItem?.duration === 'number'
      ? mediaItem.duration
      : null;

  const elapsed =
    typeof currentMedia?.elapsed_time === 'number' ? currentMedia.elapsed_time : null;

  return { title, artist, album, artworkUrl, duration, elapsed };
}

export async function fetchMusicAssistantNowPlaying(
  baseUrl: string,
  token?: string
): Promise<MusicAssistantNowPlaying> {
  const empty: MusicAssistantNowPlaying = {
    available: false,
    isPlaying: false,
    state: 'idle',
    playerId: null,
    playerName: null,
    title: null,
    artist: null,
    album: null,
    artworkUrl: null,
    duration: null,
    elapsed: null,
    volumeLevel: null,
  };

  const playersRes = await callMaRpc(baseUrl, 'players/all', {}, token);
  if (!playersRes.ok) {
    return {
      ...empty,
      authRequired: playersRes.status === 401 || playersRes.status === 403,
      error: playersRes.error,
    };
  }

  const players: any[] = Array.isArray(playersRes.result) ? playersRes.result : [];

  // Also fetch active player queues for richer track metadata when available
  const queuesRes = await callMaRpc(baseUrl, 'player_queues/all', {}, token);
  const queues: any[] = queuesRes.ok && Array.isArray(queuesRes.result) ? queuesRes.result : [];
  const queueById = new Map<string, any>();
  for (const q of queues) {
    if (q && typeof q.queue_id === 'string') {
      queueById.set(q.queue_id, q);
    }
  }

  const normalizeState = (raw: any): 'playing' | 'paused' | 'idle' | 'off' => {
    const val = String(raw || '').toLowerCase();
    if (val === 'playing') return 'playing';
    if (val === 'paused') return 'paused';
    if (val === 'off') return 'off';
    return 'idle';
  };

  // Prefer actively playing players (and ignore unavailable/hidden ones)
  const availablePlayers = players.filter((p) => p && p.available !== false && p.enabled !== false);
  const playingPlayer = availablePlayers.find(
    (p) => normalizeState(p.playback_state ?? p.state) === 'playing'
  );
  const pausedWithMediaPlayer = availablePlayers.find(
    (p) =>
      normalizeState(p.playback_state ?? p.state) === 'paused' &&
      (p.current_media?.title || queueById.get(p.active_source || p.player_id)?.current_item)
  );

  const chosen = playingPlayer || pausedWithMediaPlayer || null;
  if (!chosen) {
    return {
      ...empty,
      available: true,
      isPlaying: false,
      state: 'idle',
    };
  }

  const playerId = String(chosen.player_id || '');
  const playerName = String(chosen.display_name || chosen.name || 'Music Assistant');
  const state = normalizeState(chosen.playback_state ?? chosen.state);
  const queue = queueById.get(chosen.active_source || playerId) || queueById.get(playerId);
  const queueItem = queue?.current_item?.media_item || queue?.current_item || null;
  const currentMedia = chosen.current_media || null;

  const track = extractTrackFields(queueItem, currentMedia);

  return {
    available: true,
    isPlaying: state === 'playing',
    state,
    playerId: playerId || null,
    playerName,
    title: track.title || queue?.current_item?.name || null,
    artist: track.artist,
    album: track.album,
    artworkUrl: track.artworkUrl,
    duration: track.duration ?? (typeof queue?.current_item?.duration === 'number' ? queue.current_item.duration : null),
    elapsed: track.elapsed ?? (typeof queue?.elapsed_time === 'number' ? queue.elapsed_time : null),
    volumeLevel: typeof chosen.volume_level === 'number' ? Math.round(chosen.volume_level) : null,
  };
}

export async function sendMusicAssistantCommand(
  baseUrl: string,
  playerId: string,
  command: MusicAssistantCommand,
  token?: string
): Promise<{ ok: boolean; error?: string }> {
  if (!ALLOWED_MA_COMMANDS.has(command)) {
    return { ok: false, error: 'Unsupported playback command' };
  }
  const cleanPlayerId = (playerId || '').trim();
  if (!cleanPlayerId || cleanPlayerId.length > 160) {
    return { ok: false, error: 'Missing player ID' };
  }

  const rpcCommand = `players/cmd/${command}`;
  const res = await callMaRpc(baseUrl, rpcCommand, { player_id: cleanPlayerId }, token);
  return { ok: res.ok, error: res.error };
}

/**
 * Safely resolves an artwork source against the configured Music Assistant server
 * so our artwork proxy only fetches from the configured local Music Assistant host
 * (or validated public HTTPS album artwork CDNs like Spotify/LastFM/Apple/MusicBrainz).
 */
export function resolveMusicAssistantArtworkTarget(
  baseUrl: string,
  rawSrc: string
): string | null {
  const safeBase = normalizeBaseUrl(baseUrl);
  if (!safeBase || !rawSrc) return null;

  const trimmed = rawSrc.trim();
  if (!trimmed || trimmed.length > 1200) return null;

  try {
    const baseParsed = new URL(safeBase);
    if (trimmed.startsWith('/')) {
      const target = new URL(trimmed, baseParsed.origin);
      if (target.origin !== baseParsed.origin) return null;
      return target.toString();
    }

    const parsed = new URL(trimmed);
    if (parsed.origin === baseParsed.origin) {
      return parsed.toString();
    }

    // Allow HTTPS external album cover URLs (reject private/link-local non-MA hosts)
    if (parsed.protocol === 'https:') {
      const host = parsed.hostname.toLowerCase();
      if (
        host === 'localhost' ||
        host.startsWith('127.') ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        host.startsWith('169.254.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
        host === '::1'
      ) {
        return null;
      }
      return parsed.toString();
    }

    return null;
  } catch {
    return null;
  }
}
