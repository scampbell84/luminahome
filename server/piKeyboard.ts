import { execFile, spawn } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import type { Request } from 'express';

const execFileAsync = promisify(execFile);

export type DisplayServerKind = 'wayland' | 'x11' | 'unknown';

export type AllowedSpecialKey =
  | 'Return'
  | 'Tab'
  | 'Shift_Tab'
  | 'BackSpace'
  | 'Escape'
  | 'Left'
  | 'Right'
  | 'Up'
  | 'Down'
  | 'select_all'
  | 'clear_field';

export const ALLOWED_SPECIAL_KEYS: ReadonlySet<AllowedSpecialKey> = new Set<AllowedSpecialKey>([
  'Return',
  'Tab',
  'Shift_Tab',
  'BackSpace',
  'Escape',
  'Left',
  'Right',
  'Up',
  'Down',
  'select_all',
  'clear_field',
]);

export interface PiDisplayEnv {
  displayServer: DisplayServerKind;
  env: NodeJS.ProcessEnv;
  uid: number | null;
}

export interface PiKeyboardStatus {
  platform: string;
  isLinux: boolean;
  displayServer: DisplayServerKind;
  hasOsk: boolean;
  oskTool: string | null;
  oskRunning: boolean;
  hasTyper: boolean;
  typerTool: string | null;
  installCommand: string;
  canAutoInstall: boolean;
}

/**
 * Verifies that an incoming HTTP request originates from loopback or a private
 * local-network (RFC1918 / link-local / ULA) IP address so OS keyboard control
 * stays strictly confined to the user's home Wi-Fi.
 */
export function isLocalLanRequest(req: Request): boolean {
  const rawAddr = req.socket?.remoteAddress || req.ip || '';
  const addr = rawAddr.replace(/^::ffff:/i, '').trim().toLowerCase();

  if (!addr) return false;
  if (addr === '127.0.0.1' || addr === '::1' || addr === 'localhost') return true;
  if (addr.startsWith('10.')) return true;
  if (addr.startsWith('192.168.')) return true;
  if (addr.startsWith('169.254.')) return true;
  if (addr.startsWith('fc') || addr.startsWith('fd') || addr.startsWith('fe80:')) return true;

  // 172.16.0.0 - 172.31.255.255
  const match172 = /^172\.(\d+)\./.exec(addr);
  if (match172) {
    const secondOctet = Number(match172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }

  return false;
}

async function whichBinary(name: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync('which', [name], { timeout: 2000 });
    const found = stdout.trim();
    return found || null;
  } catch {
    return null;
  }
}

async function isProcessRunning(name: string): Promise<boolean> {
  try {
    await execFileAsync('pgrep', ['-x', name], { timeout: 2000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Auto-detects active Wayland or X11 display session on Raspberry Pi OS,
 * even when Node.js is launched from a headless systemd service.
 */
export function detectPiDisplaySession(): PiDisplayEnv {
  const baseEnv: NodeJS.ProcessEnv = { ...process.env };
  if (process.platform !== 'linux') {
    return { displayServer: 'unknown', env: baseEnv, uid: null };
  }

  // 1. Prefer an active Wayland socket in env or /run/user/<uid>/wayland-*
  if (baseEnv.WAYLAND_DISPLAY && baseEnv.XDG_RUNTIME_DIR) {
    const sockPath = path.join(baseEnv.XDG_RUNTIME_DIR, baseEnv.WAYLAND_DISPLAY);
    if (fs.existsSync(sockPath)) {
      return { displayServer: 'wayland', env: baseEnv, uid: null };
    }
  }

  try {
    if (fs.existsSync('/run/user')) {
      const uidDirs = fs
        .readdirSync('/run/user')
        .filter((d) => /^\d+$/.test(d))
        .sort((a, b) => Number(a) - Number(b));

      for (const uidStr of uidDirs) {
        const runtimeDir = path.join('/run/user', uidStr);
        try {
          const entries = fs.readdirSync(runtimeDir);
          const waylandSock = entries.find((e) => /^wayland-\d+$/.test(e));
          if (waylandSock) {
            const env: NodeJS.ProcessEnv = {
              ...baseEnv,
              XDG_RUNTIME_DIR: runtimeDir,
              WAYLAND_DISPLAY: waylandSock,
              DBUS_SESSION_BUS_ADDRESS:
                baseEnv.DBUS_SESSION_BUS_ADDRESS || `unix:path=${path.join(runtimeDir, 'bus')}`,
            };
            // Also populate X11 DISPLAY if XWayland is active alongside Wayland
            if (!env.DISPLAY && fs.existsSync('/tmp/.X11-unix/X0')) {
              env.DISPLAY = ':0';
            }
            return { displayServer: 'wayland', env, uid: Number(uidStr) };
          }
        } catch {
          // Ignore unreadable user dirs
        }
      }
    }
  } catch {
    // Ignore /run/user errors
  }

  // 2. Fall back to X11 session (:0, :1, etc.)
  let detectedDisplay = baseEnv.DISPLAY || '';
  if (!detectedDisplay) {
    try {
      if (fs.existsSync('/tmp/.X11-unix')) {
        const xSocks = fs
          .readdirSync('/tmp/.X11-unix')
          .filter((e) => /^X\d+$/.test(e))
          .sort();
        if (xSocks.length > 0) {
          detectedDisplay = `:${xSocks[0].slice(1)}`;
        }
      }
    } catch {
      // Ignore
    }
  }

  if (detectedDisplay) {
    const env: NodeJS.ProcessEnv = { ...baseEnv, DISPLAY: detectedDisplay };
    if (!env.XAUTHORITY) {
      // Discover standard Raspberry Pi .Xauthority paths
      const homeCandidates = [baseEnv.HOME, '/home/pi'].filter(Boolean) as string[];
      try {
        if (fs.existsSync('/home')) {
          for (const userDir of fs.readdirSync('/home')) {
            homeCandidates.push(path.join('/home', userDir));
          }
        }
      } catch {
        // Ignore
      }
      for (const dir of homeCandidates) {
        const candidate = path.join(dir, '.Xauthority');
        if (fs.existsSync(candidate)) {
          env.XAUTHORITY = candidate;
          break;
        }
      }
    }
    return { displayServer: 'x11', env, uid: null };
  }

  return { displayServer: 'unknown', env: baseEnv, uid: null };
}

async function detectAvailableTools(displayServer: DisplayServerKind) {
  const oskOrder =
    displayServer === 'wayland'
      ? ['squeekboard', 'wvkbd-mobintl', 'wvkbd', 'onboard', 'matchbox-keyboard']
      : ['onboard', 'matchbox-keyboard', 'florence', 'squeekboard', 'wvkbd-mobintl'];

  const typerOrder =
    displayServer === 'wayland'
      ? ['wtype', 'ydotool', 'xdotool']
      : ['xdotool', 'ydotool', 'wtype'];

  let oskTool: string | null = null;
  for (const candidate of oskOrder) {
    if (await whichBinary(candidate)) {
      oskTool = candidate;
      break;
    }
  }

  let typerTool: string | null = null;
  for (const candidate of typerOrder) {
    if (await whichBinary(candidate)) {
      typerTool = candidate;
      break;
    }
  }

  const oskRunning = oskTool ? await isProcessRunning(oskTool) : false;
  return { oskTool, oskRunning, typerTool };
}

export async function getPiKeyboardStatus(): Promise<PiKeyboardStatus> {
  const isLinux = process.platform === 'linux';
  const session = detectPiDisplaySession();
  const { oskTool, oskRunning, typerTool } = isLinux
    ? await detectAvailableTools(session.displayServer)
    : { oskTool: null, oskRunning: false, typerTool: null };

  const installCommand =
    session.displayServer === 'wayland'
      ? 'sudo apt-get update && sudo apt-get install -y wtype squeekboard wvkbd'
      : 'sudo apt-get update && sudo apt-get install -y xdotool onboard matchbox-keyboard';

  return {
    platform: process.platform,
    isLinux,
    displayServer: session.displayServer,
    hasOsk: Boolean(oskTool),
    oskTool,
    oskRunning,
    hasTyper: Boolean(typerTool),
    typerTool,
    installCommand,
    canAutoInstall: isLinux,
  };
}

/**
 * Shows, hides, or toggles the Raspberry Pi's native OS on-screen keyboard.
 */
export async function togglePiOsKeyboard(
  action: 'toggle' | 'show' | 'hide' = 'toggle'
): Promise<{ ok: boolean; visible?: boolean; tool?: string; message: string }> {
  if (process.platform !== 'linux') {
    return {
      ok: false,
      message: 'System keyboard overlay is only available when running on your Raspberry Pi.',
    };
  }

  const session = detectPiDisplaySession();
  const { oskTool, oskRunning } = await detectAvailableTools(session.displayServer);

  if (!oskTool) {
    return {
      ok: false,
      message:
        'No system keyboard package is installed yet. Use "Install Pi Input Tools" to install one automatically.',
    };
  }

  // Special D-Bus handling for squeekboard on Wayland (Raspberry Pi OS Bookworm/Trixie)
  if (oskTool === 'squeekboard') {
    const wantShow = action === 'show' ? true : action === 'hide' ? false : !oskRunning;
    if (wantShow && !oskRunning) {
      const child = spawn('squeekboard', [], {
        env: session.env,
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
      await new Promise((r) => setTimeout(r, 350));
    }

    try {
      await execFileAsync(
        'busctl',
        [
          '--user',
          'call',
          'sm.puri.OSK0',
          '/sm/puri/OSK0',
          'sm.puri.OSK0',
          'SetVisible',
          'b',
          wantShow ? 'true' : 'false',
        ],
        { env: session.env, timeout: 4000 }
      );
      return {
        ok: true,
        visible: wantShow,
        tool: oskTool,
        message: wantShow ? 'System keyboard shown' : 'System keyboard hidden',
      };
    } catch {
      // Fallback: start or stop process directly
      if (wantShow) {
        return {
          ok: true,
          visible: true,
          tool: oskTool,
          message: 'Squeekboard started',
        };
      }
      await execFileAsync('pkill', ['-x', 'squeekboard'], { timeout: 2000 }).catch(() => {});
      return {
        ok: true,
        visible: false,
        tool: oskTool,
        message: 'System keyboard hidden',
      };
    }
  }

  // Generic toggle for wvkbd-mobintl / wvkbd / onboard / matchbox-keyboard / florence
  const shouldHide = action === 'hide' || (action === 'toggle' && oskRunning);
  if (shouldHide) {
    await execFileAsync('pkill', ['-x', oskTool], { timeout: 3000 }).catch(() => {});
    return {
      ok: true,
      visible: false,
      tool: oskTool,
      message: `${oskTool} hidden`,
    };
  }

  const spawnArgs = oskTool === 'wvkbd-mobintl' ? ['-L', '260'] : [];
  const child = spawn(oskTool, spawnArgs, {
    env: session.env,
    detached: true,
    stdio: 'ignore',
  });
  child.unref();

  return {
    ok: true,
    visible: true,
    tool: oskTool,
    message: `${oskTool} opened`,
  };
}

/**
 * Safely injects literal text into whichever window/iframe input is currently
 * focused on the Raspberry Pi screen using execFile (shell: false, zero shell injection).
 */
export async function typeTextOnPi(
  text: string
): Promise<{ ok: boolean; tool?: string; message: string }> {
  if (process.platform !== 'linux') {
    return {
      ok: false,
      message: 'OS keystroke injection is only active when running on the Raspberry Pi.',
    };
  }

  if (typeof text !== 'string' || text.length === 0) {
    return { ok: false, message: 'No text provided.' };
  }

  if (text.length > 512) {
    return { ok: false, message: 'Text exceeds 512-character safety limit.' };
  }

  // Reject ASCII control chars other than newline/tab
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)) {
    return { ok: false, message: 'Text contains unsupported control characters.' };
  }

  const session = detectPiDisplaySession();
  const { typerTool } = await detectAvailableTools(session.displayServer);

  if (!typerTool) {
    return {
      ok: false,
      message:
        'No OS typing helper (wtype / xdotool / ydotool) is installed on this Raspberry Pi yet.',
    };
  }

  try {
    if (typerTool === 'wtype') {
      await execFileAsync('wtype', ['--', text], { env: session.env, timeout: 6000 });
    } else if (typerTool === 'xdotool') {
      await execFileAsync(
        'xdotool',
        ['type', '--clearmodifiers', '--delay', '15', '--', text],
        { env: session.env, timeout: 8000 }
      );
    } else if (typerTool === 'ydotool') {
      await execFileAsync('ydotool', ['type', '--key-delay', '12', '--', text], {
        env: session.env,
        timeout: 8000,
      });
    }
    return { ok: true, tool: typerTool, message: 'Sent to Raspberry Pi screen' };
  } catch (err: any) {
    return {
      ok: false,
      tool: typerTool,
      message: `Could not inject text via ${typerTool}. Make sure the Pi desktop session is active.`,
    };
  }
}

/**
 * Sends a single strictly allowlisted control key (Tab, Enter, BackSpace, etc.)
 * to the active input on the Raspberry Pi display.
 */
export async function pressKeyOnPi(
  key: AllowedSpecialKey
): Promise<{ ok: boolean; tool?: string; message: string }> {
  if (!ALLOWED_SPECIAL_KEYS.has(key)) {
    return { ok: false, message: 'Unsupported key command.' };
  }

  if (process.platform !== 'linux') {
    return {
      ok: false,
      message: 'OS keystroke injection is only active when running on the Raspberry Pi.',
    };
  }

  const session = detectPiDisplaySession();
  const { typerTool } = await detectAvailableTools(session.displayServer);

  if (!typerTool) {
    return {
      ok: false,
      message: 'No OS typing helper (wtype / xdotool / ydotool) is installed on this Pi yet.',
    };
  }

  try {
    if (typerTool === 'wtype') {
      const wtypeMap: Record<AllowedSpecialKey, string[]> = {
        Return: ['-k', 'Return'],
        Tab: ['-k', 'Tab'],
        Shift_Tab: ['-M', 'shift', '-k', 'Tab', '-m', 'shift'],
        BackSpace: ['-k', 'BackSpace'],
        Escape: ['-k', 'Escape'],
        Left: ['-k', 'Left'],
        Right: ['-k', 'Right'],
        Up: ['-k', 'Up'],
        Down: ['-k', 'Down'],
        select_all: ['-M', 'ctrl', '-k', 'a', '-m', 'ctrl'],
        clear_field: ['-M', 'ctrl', '-k', 'a', '-m', 'ctrl', '-k', 'BackSpace'],
      };
      await execFileAsync('wtype', wtypeMap[key], { env: session.env, timeout: 5000 });
    } else if (typerTool === 'xdotool') {
      const xdoMap: Record<AllowedSpecialKey, string[]> = {
        Return: ['key', '--clearmodifiers', 'Return'],
        Tab: ['key', '--clearmodifiers', 'Tab'],
        Shift_Tab: ['key', '--clearmodifiers', 'shift+Tab'],
        BackSpace: ['key', '--clearmodifiers', 'BackSpace'],
        Escape: ['key', '--clearmodifiers', 'Escape'],
        Left: ['key', '--clearmodifiers', 'Left'],
        Right: ['key', '--clearmodifiers', 'Right'],
        Up: ['key', '--clearmodifiers', 'Up'],
        Down: ['key', '--clearmodifiers', 'Down'],
        select_all: ['key', '--clearmodifiers', 'ctrl+a'],
        clear_field: ['key', '--clearmodifiers', 'ctrl+a', 'BackSpace'],
      };
      await execFileAsync('xdotool', xdoMap[key], { env: session.env, timeout: 5000 });
    } else if (typerTool === 'ydotool') {
      // Linux evdev keycodes for ydotool
      const ydoMap: Record<AllowedSpecialKey, string[]> = {
        Return: ['key', '28:1', '28:0'],
        Tab: ['key', '15:1', '15:0'],
        Shift_Tab: ['key', '42:1', '15:1', '15:0', '42:0'],
        BackSpace: ['key', '14:1', '14:0'],
        Escape: ['key', '1:1', '1:0'],
        Left: ['key', '105:1', '105:0'],
        Right: ['key', '106:1', '106:0'],
        Up: ['key', '103:1', '103:0'],
        Down: ['key', '108:1', '108:0'],
        select_all: ['key', '29:1', '30:1', '30:0', '29:0'],
        clear_field: ['key', '29:1', '30:1', '30:0', '29:0', '14:1', '14:0'],
      };
      await execFileAsync('ydotool', ydoMap[key], { env: session.env, timeout: 5000 });
    }

    return { ok: true, tool: typerTool, message: `Key ${key} sent` };
  } catch {
    return {
      ok: false,
      tool: typerTool,
      message: `Failed to send key via ${typerTool}.`,
    };
  }
}

/**
 * Installs allowlisted Raspberry Pi OS keyboard & keystroke helper packages
 * via non-interactive sudo apt-get (zero arbitrary user arguments).
 */
export async function installPiInputTools(): Promise<{
  ok: boolean;
  installed: string[];
  message: string;
  status: PiKeyboardStatus;
}> {
  if (process.platform !== 'linux') {
    const status = await getPiKeyboardStatus();
    return {
      ok: false,
      installed: [],
      message: 'Automatic package installation is only supported on Raspberry Pi Linux.',
      status,
    };
  }

  const session = detectPiDisplaySession();
  const allowlistedPackages =
    session.displayServer === 'wayland'
      ? ['wtype', 'squeekboard', 'wvkbd', 'xdotool']
      : ['xdotool', 'onboard', 'matchbox-keyboard'];

  const installed: string[] = [];

  try {
    await execFileAsync('sudo', ['-n', 'apt-get', 'update'], { timeout: 60000 });
  } catch {
    const status = await getPiKeyboardStatus();
    return {
      ok: false,
      installed: [],
      message:
        'Non-interactive sudo is not permitted on this Pi. Run the terminal command shown below once via SSH.',
      status,
    };
  }

  for (const pkg of allowlistedPackages) {
    try {
      await execFileAsync(
        'sudo',
        ['-n', 'env', 'DEBIAN_FRONTEND=noninteractive', 'apt-get', 'install', '-y', pkg],
        { timeout: 90000 }
      );
      installed.push(pkg);
    } catch {
      // Some package names vary across Pi OS releases; continue installing remaining allowlisted tools
    }
  }

  const status = await getPiKeyboardStatus();
  const ok = status.hasTyper || status.hasOsk;

  return {
    ok,
    installed,
    message: ok
      ? `Ready! Installed: ${installed.join(', ') || 'input helpers'}.`
      : 'Could not install input packages automatically. Please run the command shown below via SSH.',
    status,
  };
}
