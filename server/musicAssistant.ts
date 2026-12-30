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
  playerCount?: number;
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
  args?: Record<string, unknown>,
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

  const payload: Record<string, unknown> = {
    message_id: `lumina-${Date.now()}`,
    command,
  };
  if (args && Object.keys(args).length > 0) {
    payload.args = args;
  }

  try {
    const res = await fetch(`${safeBase}/api`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4500),
    });

    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        status: res.status,
        error: 'Music Assistant requires an access token (401 Unauthorized)',
      };
    }

    if (!res.ok) {
      return { ok: false, status: res.status, error: `Music Assistant returned HTTP ${res.status}` };
    }

    const data = await res.json();
    if (data && typeof data === 'object' && !Array.isArray(data) && 'error_code' in data) {
      const code = String(data.error_code || '');
      const details = String(data.details || code || 'Music Assistant error');
      const isAuth =
        code.toLowerCase().includes('auth') ||
        details.toLowerCase().includes('unauthorized') ||
        details.toLowerCase().includes('authentication');
      return {
        ok: false,
        status: isAuth ? 401 : 500,
        error: details,
      };
    }

    const result =
      data && typeof data === 'object' && !Array.isArray(data) && 'result' in data
        ? data.result
        : data;
    return { ok: true, status: res.status, result };
  } catch (err: any) {
    return {
      ok: false,
      status: 503,
      error:
        err?.name === 'TimeoutError'
          ? 'Connection to Music Assistant timed out'
          : 'Could not reach Music Assistant on this network',
    };
  }
}

function extractImageProxyUrl(rawImage: any): string | null {
  if (!rawImage) return null;

  if (typeof rawImage === 'string') {
    const pathStr = rawImage.trim();
    if (!pathStr) return null;
    if (/^https?:\/\//i.test(pathStr) || pathStr.startsWith('/')) {
      return `/api/music-assistant/artwork?src=${encodeURIComponent(pathStr)}`;
    }
    return null;
  }

  if (typeof rawImage === 'object') {
    const pathStr =
      typeof rawImage.path === 'string'
        ? rawImage.path.trim()
        : typeof rawImage.url === 'string'
        ? rawImage.url.trim()
        : '';
    if (!pathStr) return null;

    // Prefer Music Assistant's built-in /imageproxy when provider metadata is present & image is not remotely accessible
    if (rawImage.provider && rawImage.remotely_accessible === false) {
      const proxyPath = `/imageproxy?path=${encodeURIComponent(pathStr)}&provider=${encodeURIComponent(String(rawImage.provider))}&size=256`;
      return `/api/music-assistant/artwork?src=${encodeURIComponent(proxyPath)}`;
    }

    if (/^https?:\/\//i.test(pathStr) || pathStr.startsWith('/')) {
      return `/api/music-assistant/artwork?src=${encodeURIComponent(pathStr)}`;
    }

    if (rawImage.provider) {
      const proxyPath = `/imageproxy?path=${encodeURIComponent(pathStr)}&provider=${encodeURIComponent(String(rawImage.provider))}&size=256`;
      return `/api/music-assistant/artwork?src=${encodeURIComponent(proxyPath)}`;
    }
  }

  return null;
}

function extractTrackFields(queueItemObj: any, currentMedia: any) {
  const mediaItem = queueItemObj?.media_item || queueItemObj || null;
  const streamTitle =
    typeof queueItemObj?.streamdetails?.stream_title === 'string'
      ? queueItemObj.streamdetails.stream_title.trim()
      : '';

  // Live radio streams often supply "Artist - Song Title" in streamdetails.stream_title
  let streamArtist: string | null = null;
  let streamTrackTitle: string | null = null;
  if (streamTitle) {
    const sepIdx = streamTitle.indexOf(' - ');
    if (sepIdx > 0 && sepIdx < streamTitle.length - 3) {
      streamArtist = streamTitle.slice(0, sepIdx).trim();
      streamTrackTitle = streamTitle.slice(sepIdx + 3).trim();
    } else {
      streamTrackTitle = streamTitle;
    }
  }

  const title =
    streamTrackTitle ||
    (typeof currentMedia?.title === 'string' && currentMedia.title.trim()) ||
    (typeof mediaItem?.name === 'string' && mediaItem.name.trim()) ||
    (typeof mediaItem?.title === 'string' && mediaItem.title.trim()) ||
    (typeof queueItemObj?.name === 'string' && queueItemObj.name.trim()) ||
    null;

  let artist: string | null = streamArtist;
  if (!artist) {
    if (typeof currentMedia?.artist === 'string' && currentMedia.artist.trim()) {
      artist = currentMedia.artist.trim();
    } else if (Array.isArray(mediaItem?.artists) && mediaItem.artists.length > 0) {
      artist = mediaItem.artists
        .map((a: any) => (typeof a === 'string' ? a : a?.name))
        .filter(Boolean)
        .join(', ');
    } else if (typeof mediaItem?.artist_str === 'string' && mediaItem.artist_str.trim()) {
      artist = mediaItem.artist_str.trim();
    } else if (
      streamTrackTitle &&
      typeof queueItemObj?.name === 'string' &&
      queueItemObj.name.trim() &&
      queueItemObj.name.trim() !== streamTrackTitle
    ) {
      // Show station name as subtitle for live radio streams
      artist = queueItemObj.name.trim();
    }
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
    queueItemObj?.image ||
    mediaItem?.image ||
    (Array.isArray(mediaItem?.metadata?.images) ? mediaItem.metadata.images[0] : null) ||
    mediaItem?.album?.image ||
    null;

  const artworkUrl = extractImageProxyUrl(rawImage);

  const duration =
    typeof currentMedia?.duration === 'number'
      ? currentMedia.duration
      : typeof queueItemObj?.duration === 'number'
      ? queueItemObj.duration
      : typeof mediaItem?.duration === 'number'
      ? mediaItem.duration
      : null;

  const elapsed =
    typeof currentMedia?.elapsed_time === 'number' ? currentMedia.elapsed_time : null;

  return { title, artist, album, artworkUrl, duration, elapsed };
}

function normalizePlaybackState(raw: any): 'playing' | 'paused' | 'idle' | 'off' {
  const val = String(raw || '').toLowerCase();
  if (val === 'playing') return 'playing';
  if (val === 'paused') return 'paused';
  if (val === 'off') return 'off';
  return 'idle';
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

  const [playersRes, queuesRes] = await Promise.all([
    callMaRpc(baseUrl, 'players/all', undefined, token),
    callMaRpc(baseUrl, 'player_queues/all', undefined, token),
  ]);

  if (!playersRes.ok && !queuesRes.ok) {
    const primaryErr = playersRes.status === 401 || playersRes.status === 403 ? playersRes : playersRes;
    return {
      ...empty,
      authRequired: primaryErr.status === 401 || primaryErr.status === 403,
      error: primaryErr.error,
    };
  }

  const players: any[] = playersRes.ok && Array.isArray(playersRes.result) ? playersRes.result : [];
  const queues: any[] = queuesRes.ok && Array.isArray(queuesRes.result) ? queuesRes.result : [];

  const playerById = new Map<string, any>();
  for (const p of players) {
    if (p && typeof p.player_id === 'string') {
      playerById.set(p.player_id, p);
    }
  }

  const queueById = new Map<string, any>();
  for (const q of queues) {
    if (q && typeof q.queue_id === 'string') {
      queueById.set(q.queue_id, q);
    }
  }

  const availablePlayers = players.filter((p) => p && p.available !== false && p.enabled !== false);
  const availableQueues = queues.filter((q) => q && q.available !== false);

  // 1. Prefer an actively playing queue with an active item (handles speaker groups, Sendspin, Sonos, Cast, AirPlay cleanly)
  const playingQueue =
    availableQueues.find((q) => normalizePlaybackState(q.state) === 'playing' && q.current_item) ||
    availableQueues.find((q) => normalizePlaybackState(q.state) === 'playing') ||
    null;

  // 2. Also look for any actively playing player (covers external sources like Spotify Connect / AirPlay direct)
  const playingPlayer =
    availablePlayers.find(
      (p) => normalizePlaybackState(p.playback_state ?? p.state) === 'playing' && !p.synced_to
    ) ||
    availablePlayers.find(
      (p) => normalizePlaybackState(p.playback_state ?? p.state) === 'playing'
    ) ||
    null;

  // 3. Fallback to a paused player/queue with media (used by /remote companion; Home bar only shows while isPlaying === true)
  const pausedQueue =
    !playingQueue && !playingPlayer
      ? availableQueues.find((q) => normalizePlaybackState(q.state) === 'paused' && q.current_item) || null
      : null;

  const pausedPlayer =
    !playingQueue && !playingPlayer && !pausedQueue
      ? availablePlayers.find(
          (p) =>
            normalizePlaybackState(p.playback_state ?? p.state) === 'paused' &&
            (p.current_media?.title || queueById.get(p.active_source || p.player_id)?.current_item)
        ) || null
      : null;

  let chosenPlayer: any = null;
  let chosenQueue: any = null;
  let state: 'playing' | 'paused' | 'idle' | 'off' = 'idle';

  if (playingQueue) {
    chosenQueue = playingQueue;
    chosenPlayer = playerById.get(playingQueue.queue_id) || playingPlayer || null;
    state = 'playing';
  } else if (playingPlayer) {
    chosenPlayer = playingPlayer;
    chosenQueue =
      queueById.get(playingPlayer.active_source || '') ||
      queueById.get(playingPlayer.active_group || '') ||
      queueById.get(playingPlayer.synced_to || '') ||
      queueById.get(playingPlayer.player_id || '') ||
      null;
    state = 'playing';
  } else if (pausedQueue) {
    chosenQueue = pausedQueue;
    chosenPlayer = playerById.get(pausedQueue.queue_id) || null;
    state = 'paused';
  } else if (pausedPlayer) {
    chosenPlayer = pausedPlayer;
    chosenQueue =
      queueById.get(pausedPlayer.active_source || '') ||
      queueById.get(pausedPlayer.player_id || '') ||
      null;
    state = 'paused';
  }

  if (!chosenPlayer && !chosenQueue) {
    return {
      ...empty,
      available: true,
      isPlaying: false,
      state: 'idle',
      playerCount: availablePlayers.length || availableQueues.length,
    };
  }

  const playerId = String(chosenPlayer?.player_id || chosenQueue?.queue_id || '');
  const playerName = String(
    chosenPlayer?.display_name ||
      chosenPlayer?.name ||
      chosenQueue?.display_name ||
      'Music Assistant'
  );
  const queueItemObj = chosenQueue?.current_item || null;
  const currentMedia = chosenPlayer?.current_media || null;

  const track = extractTrackFields(queueItemObj, currentMedia);

  // Guarantee a clean display title whenever a player is actively playing (e.g. untitled radio stream)
  const effectiveTitle =
    track.title ||
    (state === 'playing' ? `Playing on ${playerName}` : null);

  return {
    available: true,
    isPlaying: state === 'playing',
    state,
    playerId: playerId || null,
    playerName,
    title: effectiveTitle,
    artist: track.artist,
    album: track.album,
    artworkUrl: track.artworkUrl,
    duration: track.duration,
    elapsed:
      track.elapsed ??
      (typeof chosenQueue?.elapsed_time === 'number' ? chosenQueue.elapsed_time : null),
    volumeLevel:
      typeof chosenPlayer?.volume_level === 'number'
        ? Math.round(chosenPlayer.volume_level)
        : null,
    playerCount: availablePlayers.length || availableQueues.length,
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
  if (res.ok) {
    return { ok: true };
  }

  // Fallback to player_queues commands for play_pause / next / previous (works on queue IDs & groups)
  if (command === 'play_pause' || command === 'next' || command === 'previous') {
    const queueRes = await callMaRpc(
      baseUrl,
      `player_queues/${command}`,
      { queue_id: cleanPlayerId },
      token
    );
    if (queueRes.ok) {
      return { ok: true };
    }
  }

  return { ok: false, error: res.error };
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
