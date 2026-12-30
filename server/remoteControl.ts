import type { Response } from 'express';

export type RemoteNavigationTab =
  | 'home'
  | 'calendar'
  | 'weather'
  | 'kitchen'
  | 'rewards'
  | 'advent'
  | 'home-assistant'
  | 'music-assistant'
  | 'settings';

export const ALLOWED_REMOTE_TABS: ReadonlySet<RemoteNavigationTab> = new Set([
  'home',
  'calendar',
  'weather',
  'kitchen',
  'rewards',
  'advent',
  'home-assistant',
  'music-assistant',
  'settings',
]);

export interface WallDisplayState {
  activeTab: RemoteNavigationTab;
  isScreensaverActive: boolean;
  isPartyActive: boolean;
  updatedAt: string;
}

export type RemoteWallCommand =
  | { type: 'navigate'; tab: RemoteNavigationTab }
  | { type: 'screensaver'; active: boolean }
  | { type: 'party'; active: boolean }
  | { type: 'refresh' }
  | { type: 'briefing' }
  | { type: 'config_updated' }
  | { type: 'calendar_updated' };

let currentWallState: WallDisplayState = {
  activeTab: 'home',
  isScreensaverActive: false,
  isPartyActive: false,
  updatedAt: new Date().toISOString(),
};

const sseClients = new Set<Response>();

export function getWallDisplayState(): WallDisplayState & { connectedDisplays: number } {
  return {
    ...currentWallState,
    connectedDisplays: sseClients.size,
  };
}

export function updateWallDisplayState(partial: Partial<WallDisplayState>): WallDisplayState {
  if (partial.activeTab && ALLOWED_REMOTE_TABS.has(partial.activeTab)) {
    currentWallState.activeTab = partial.activeTab;
  }
  if (typeof partial.isScreensaverActive === 'boolean') {
    currentWallState.isScreensaverActive = partial.isScreensaverActive;
  }
  if (typeof partial.isPartyActive === 'boolean') {
    currentWallState.isPartyActive = partial.isPartyActive;
  }
  currentWallState.updatedAt = new Date().toISOString();
  return { ...currentWallState };
}

export function registerRemoteSseClient(res: Response): () => void {
  sseClients.add(res);

  // Send immediate connected handshake + current state
  try {
    res.write(`event: connected\ndata: ${JSON.stringify(getWallDisplayState())}\n\n`);
  } catch {
    sseClients.delete(res);
  }

  // Keep-alive heartbeat every 25s so proxies/browsers keep SSE open
  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  return () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  };
}

export function broadcastRemoteCommand(command: RemoteWallCommand): number {
  // Optimistically mirror requested state so phone UI reflects it immediately
  if (command.type === 'navigate') {
    updateWallDisplayState({
      activeTab: command.tab,
      isScreensaverActive: false,
      isPartyActive: false,
    });
  } else if (command.type === 'screensaver') {
    updateWallDisplayState({ isScreensaverActive: command.active });
  } else if (command.type === 'party') {
    updateWallDisplayState({ isPartyActive: command.active });
  }

  const payload = `event: command\ndata: ${JSON.stringify({
    ...command,
    sentAt: new Date().toISOString(),
  })}\n\n`;

  let delivered = 0;
  for (const client of Array.from(sseClients)) {
    try {
      client.write(payload);
      delivered += 1;
    } catch {
      sseClients.delete(client);
    }
  }
  return delivered;
}
