import React, { useState, useEffect, useCallback } from 'react';
import {
  Keyboard,
  Send,
  Eye,
  EyeOff,
  CornerDownLeft,
  Delete,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Download,
  Copy,
  Check,
  RefreshCw,
  Trash2,
} from 'lucide-react';

interface KeyboardStatus {
  platform: string;
  isLinux: boolean;
  displayServer: 'wayland' | 'x11' | 'unknown';
  hasOsk: boolean;
  oskTool: string | null;
  oskRunning: boolean;
  hasTyper: boolean;
  typerTool: string | null;
  installCommand: string;
  canAutoInstall: boolean;
  remoteUrl?: string;
}

interface RemoteKeyboardScreenProps {
  onBackToDisplay: () => void;
}

export const RemoteKeyboardScreen: React.FC<RemoteKeyboardScreenProps> = ({
  onBackToDisplay,
}) => {
  const [status, setStatus] = useState<KeyboardStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [freeText, setFreeText] = useState<string>('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedInstall, setCopiedInstall] = useState<boolean>(false);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/system/keyboard/status');
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const sendText = async (
    text: string,
    followKey?: 'Tab' | 'Return',
    actionKey = 'text',
    onSuccess?: () => void
  ) => {
    if (!text) return;
    setBusyAction(actionKey);
    try {
      const res = await fetch('/api/system/keyboard/type', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, followKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onSuccess?.();
        showNotice(
          'success',
          followKey === 'Tab'
            ? 'Sent username and pressed Tab on Raspberry Pi'
            : followKey === 'Return'
            ? 'Sent password and pressed Enter on Raspberry Pi'
            : 'Sent text to Raspberry Pi screen'
        );
      } else {
        showNotice('error', data.message || 'Could not send keystrokes to Raspberry Pi.');
      }
    } catch {
      showNotice('error', 'Network error contacting the Raspberry Pi.');
    } finally {
      setBusyAction(null);
    }
  };

  const sendKey = async (key: string, label: string) => {
    setBusyAction(`key-${key}`);
    try {
      const res = await fetch('/api/system/keyboard/key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showNotice('success', `Sent ${label} to Raspberry Pi`);
      } else {
        showNotice('error', data.message || `Failed to send ${label}.`);
      }
    } catch {
      showNotice('error', 'Network error contacting the Raspberry Pi.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleOsk = async () => {
    setBusyAction('osk');
    try {
      const res = await fetch('/api/system/keyboard/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showNotice('success', data.message || 'Toggled Raspberry Pi system keyboard');
        loadStatus();
      } else {
        showNotice('error', data.message || 'Could not toggle Pi system keyboard.');
      }
    } catch {
      showNotice('error', 'Network error contacting the Raspberry Pi.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleInstallTools = async () => {
    setBusyAction('install');
    try {
      const res = await fetch('/api/system/keyboard/install', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (data.status) {
        setStatus((prev) => ({ ...(prev || {}), ...data.status }));
      }
      showNotice(res.ok ? 'success' : 'error', data.message || 'Installation finished.');
    } catch {
      showNotice('error', 'Could not install input tools automatically.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyCommand = async () => {
    if (!status?.installCommand) return;
    try {
      await navigator.clipboard.writeText(status.installCommand);
      setCopiedInstall(true);
      window.setTimeout(() => setCopiedInstall(false), 2000);
    } catch {
      setCopiedInstall(false);
    }
  };

  const needsSetup = status && !status.hasTyper && !status.hasOsk;

  return (
    <div className="min-h-screen w-full bg-[#090d16] text-white overflow-y-auto px-4 py-6 sm:py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-400 shrink-0">
              <Keyboard className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Raspberry Pi Local Keyboard
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                <span>Local Wi-Fi Only</span>
                <span aria-hidden="true">·</span>
                {loadingStatus ? (
                  <span>Detecting Pi display...</span>
                ) : status ? (
                  <span className={status.hasTyper ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
                    {status.displayServer === 'unknown' ? status.platform : status.displayServer.toUpperCase()}
                    {' · '}
                    {status.typerTool ? `${status.typerTool} ready` : 'Input helper needed'}
                  </span>
                ) : (
                  <span>Ready</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadStatus}
              aria-label="Refresh status"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin text-sky-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onBackToDisplay}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-4 h-4 text-sky-400" />
              <span>Open Display</span>
            </button>
          </div>
        </header>

        {/* Live Action Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl border text-sm font-medium flex items-center gap-2.5 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Setup Helper Banner if Raspberry Pi doesn't have wtype/xdotool yet */}
        {needsSetup && (
          <section className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-5 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-amber-200">
                  One-Time Raspberry Pi Input Tool Setup
                </h2>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  To type into embedded apps like Music Assistant or pop up a native OS keyboard overlay, install the lightweight Pi input helpers once.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {status.canAutoInstall && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleInstallTools}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {busyAction === 'install' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{busyAction === 'install' ? 'Installing...' : '1-Tap Install Pi Input Tools'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyCommand}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedInstall ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-sky-300" />}
                <span>{copiedInstall ? 'Copied Command' : 'Copy SSH Command'}</span>
              </button>
            </div>

            <pre className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
              {status.installCommand}
            </pre>
          </section>
        )}

        {/* Card 1: Quick Sign-In (Username & Password) */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-white">Quick Sign-In to Pi Screen</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Tap the <strong className="text-slate-200">Username</strong> box on your Raspberry Pi screen once, then send your username and password directly from this device.
            </p>
          </div>

          {/* Username Row */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendText(username, 'Tab', 'username', () => setUsername(''));
            }}
            className="space-y-2"
          >
            <label htmlFor="pi-remote-username" className="block text-xs font-semibold text-slate-300">
              Username
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="pi-remote-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Type or autofill username..."
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={!username || busyAction !== null}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
              >
                {busyAction === 'username' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Send + Tab</span>
              </button>
            </div>
          </form>

          {/* Password Row */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendText(password, 'Return', 'password', () => setPassword(''));
            }}
            className="space-y-2"
          >
            <label htmlFor="pi-remote-password" className="block text-xs font-semibold text-slate-300">
              Password
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <input
                  id="pi-remote-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Type or paste password..."
                  className="w-full min-h-[48px] pl-4 pr-12 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] rounded-lg text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={!password || busyAction !== null}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
              >
                {busyAction === 'password' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CornerDownLeft className="w-4 h-4" />
                )}
                <span>Send + Enter</span>
              </button>
            </div>
          </form>
        </section>

        {/* Card 2: Free Text & Control Keys */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-bold text-white">Send Text &amp; Control Keys</h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendText(freeText, undefined, 'freetext', () => setFreeText(''));
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder="Type any text, search query, or URL..."
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={!freeText || busyAction !== null}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-xl bg-slate-100 hover:bg-white text-slate-950 font-bold text-sm transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Send Text</span>
            </button>
          </form>

          {/* Primary Action Keys */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => sendKey('Tab', 'Tab')}
              className="min-h-[46px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Tab (Next Field)
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => sendKey('Return', 'Enter')}
              className="min-h-[46px] px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sm font-semibold text-sky-200 transition-colors cursor-pointer"
            >
              Enter / Submit
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => sendKey('BackSpace', 'Backspace')}
              className="min-h-[46px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Delete className="w-4 h-4 text-rose-300" />
              <span>Backspace</span>
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => sendKey('clear_field', 'Clear Field')}
              className="min-h-[46px] px-3 rounded-xl bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-400/40 text-sm font-semibold text-slate-200 hover:text-rose-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Field</span>
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => sendKey('Shift_Tab', 'Shift+Tab')}
              className="min-h-[46px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Previous Field
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => sendKey('Escape', 'Escape')}
              className="min-h-[46px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Escape
            </button>
          </div>

          {/* Arrow Navigation Row + Native OS Keyboard Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Left arrow"
                disabled={busyAction !== null}
                onClick={() => sendKey('Left', 'Left Arrow')}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Up arrow"
                disabled={busyAction !== null}
                onClick={() => sendKey('Up', 'Up Arrow')}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Down arrow"
                disabled={busyAction !== null}
                onClick={() => sendKey('Down', 'Down Arrow')}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Right arrow"
                disabled={busyAction !== null}
                onClick={() => sendKey('Right', 'Right Arrow')}
                className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex items-center justify-center cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={handleToggleOsk}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-semibold text-sky-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Keyboard className="w-4 h-4" />
              <span>Toggle Pi OS Keyboard</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
