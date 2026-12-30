import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { SystemInfo } from '../../types/config';
import { generateQrDataUrl } from '../../utils/qrCode';
import {
  Wifi,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  Maximize2,
  X,
  RefreshCw,
  Monitor,
  Settings,
  Globe,
  Keyboard,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Download,
  ShieldCheck,
  Radio,
} from 'lucide-react';

interface PiKeyboardStatus {
  ok?: boolean;
  displayServer?: string;
  typerTool?: string | null;
  oskTool?: string | null;
  hasTyper?: boolean;
  hasOsk?: boolean;
  remoteUrl?: string;
  localDisplayUrl?: string;
}

interface WallRemoteState {
  activeTab?: string;
  isScreensaverActive?: boolean;
  isPartyActive?: boolean;
  connectedClients?: number;
  updatedAt?: string;
}

interface AddressOption {
  id: string;
  label: string;
  baseUrl: string;
  sublabel: string;
}

export const NetworkSettingsTab: React.FC = () => {
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [piStatus, setPiStatus] = useState<PiKeyboardStatus | null>(null);
  const [remoteState, setRemoteState] = useState<WallRemoteState | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedSourceId, setSelectedSourceId] = useState<string>('primary');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [largeQrDataUrl, setLargeQrDataUrl] = useState<string>('');
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [installingTools, setInstallingTools] = useState<boolean>(false);
  const [installNotice, setInstallNotice] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  const loadConnectivityInfo = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [sysRes, kbdRes, remoteRes] = await Promise.all([
        fetch('/api/system', { headers: { Accept: 'application/json' } }).catch(() => null),
        fetch('/api/system/keyboard/status', { headers: { Accept: 'application/json' } }).catch(() => null),
        fetch('/api/remote/state', { headers: { Accept: 'application/json' } }).catch(() => null),
      ]);

      if (sysRes && sysRes.ok) {
        const data = await sysRes.json();
        setSystemInfo(data);
      }
      if (kbdRes && kbdRes.ok) {
        const data = await kbdRes.json();
        setPiStatus(data);
      }
      if (remoteRes && remoteRes.ok) {
        const data = await remoteRes.json();
        setRemoteState(data.state || null);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadConnectivityInfo(false);
  }, [loadConnectivityInfo]);

  // Close enlarged QR modal with Escape key
  useEffect(() => {
    if (!qrModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQrModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qrModalOpen]);

  const currentPort = useMemo(() => {
    if (systemInfo?.displayUrl) {
      try {
        const parsed = new URL(systemInfo.displayUrl);
        if (parsed.port) return parsed.port;
      } catch {
        // Fallback below
      }
    }
    if (typeof window !== 'undefined' && window.location.port) {
      return window.location.port;
    }
    return '3000';
  }, [systemInfo?.displayUrl]);

  const browserOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const isBrowserExternalOrigin = useMemo(() => {
    if (!browserOrigin) return false;
    return (
      !browserOrigin.includes('localhost') &&
      !browserOrigin.includes('127.0.0.1') &&
      !browserOrigin.includes('192.168.') &&
      !browserOrigin.includes('10.') &&
      !browserOrigin.includes('172.')
    );
  }, [browserOrigin]);

  // Build selectable local network / origin URLs for the QR code
  const addressOptions = useMemo<AddressOption[]>(() => {
    const opts: AddressOption[] = [];
    const seen = new Set<string>();

    const interfaces = systemInfo?.networkInterfaces || [];
    interfaces.forEach((iface, idx) => {
      const base = `http://${iface.address}:${currentPort}`;
      if (!seen.has(base)) {
        seen.add(base);
        opts.push({
          id: idx === 0 ? 'primary' : `iface-${iface.name}-${iface.address}`,
          label: iface.name.startsWith('wl') ? `Wi-Fi (${iface.name})` : iface.name.startsWith('en') || iface.name.startsWith('eth') ? `Ethernet (${iface.name})` : iface.name,
          baseUrl: base,
          sublabel: iface.address,
        });
      }
    });

    if (
      systemInfo?.hostname &&
      systemInfo.hostname !== 'localhost' &&
      !systemInfo.hostname.includes(' ')
    ) {
      const cleanHost = systemInfo.hostname.replace(/\.local$/i, '');
      const mdnsBase = `http://${cleanHost}.local:${currentPort}`;
      if (!seen.has(mdnsBase)) {
        seen.add(mdnsBase);
        opts.push({
          id: 'mdns',
          label: 'mDNS (.local)',
          baseUrl: mdnsBase,
          sublabel: `${cleanHost}.local`,
        });
      }
    }

    if (browserOrigin && !seen.has(browserOrigin)) {
      seen.add(browserOrigin);
      opts.push({
        id: 'origin',
        label: isBrowserExternalOrigin ? 'Current URL' : 'Browser Address',
        baseUrl: browserOrigin,
        sublabel: browserOrigin.replace(/^https?:\/\//, ''),
      });
    }

    if (opts.length === 0) {
      opts.push({
        id: 'primary',
        label: 'Local Device',
        baseUrl: piStatus?.localDisplayUrl || `http://localhost:${currentPort}`,
        sublabel: 'localhost',
      });
    }

    return opts;
  }, [systemInfo, currentPort, browserOrigin, isBrowserExternalOrigin, piStatus?.localDisplayUrl]);

  // Default to Current URL when accessed via an external preview URL, otherwise primary LAN IP
  useEffect(() => {
    if (isBrowserExternalOrigin && addressOptions.some((o) => o.id === 'origin')) {
      setSelectedSourceId((prev) => (prev === 'primary' ? 'origin' : prev));
    }
  }, [isBrowserExternalOrigin, addressOptions]);

  const activeOption = useMemo(() => {
    return addressOptions.find((o) => o.id === selectedSourceId) || addressOptions[0];
  }, [addressOptions, selectedSourceId]);

  const companionUrl = `${activeOption.baseUrl}/remote`;
  const displayUrl = `${activeOption.baseUrl}/display`;
  const adminUrl = `${activeOption.baseUrl}/admin`;
  const mdnsCompanionUrl =
    systemInfo?.hostname && systemInfo.hostname !== 'localhost'
      ? `http://${systemInfo.hostname.replace(/\.local$/i, '')}.local:${currentPort}/remote`
      : null;

  useEffect(() => {
    let active = true;
    generateQrDataUrl(companionUrl, { width: 220, margin: 2 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    generateQrDataUrl(companionUrl, { width: 360, margin: 2 })
      .then((url) => {
        if (active) setLargeQrDataUrl(url);
      })
      .catch(() => {
        if (active) setLargeQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [companionUrl]);

  const handleCopy = async (key: string, text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleInstallPiTools = async () => {
    setInstallingTools(true);
    setInstallNotice(null);
    try {
      const res = await fetch('/api/system/keyboard/install', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.ok) {
        setInstallNotice({
          type: 'ok',
          text: data.message || 'Raspberry Pi keyboard tools installed.',
        });
        await loadConnectivityInfo(false);
      } else {
        setInstallNotice({
          type: 'warn',
          text: data.message || 'Could not automatically install Pi input tools.',
        });
      }
    } catch {
      setInstallNotice({
        type: 'warn',
        text: 'Unable to reach device installer endpoint.',
      });
    } finally {
      setInstallingTools(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Local Wi-Fi Phone Companion Hero Card */}
      <section className="hig-content-surface rounded-[20px] p-5 md:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-sky-400/18 text-sky-300 border border-sky-300/25 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[17px] font-semibold text-white tracking-[-0.015em]">
                Local Wi-Fi Phone Companion
              </h3>
              <p className="text-[13px] text-white/58 mt-0.5 leading-relaxed max-w-2xl">
                Scan the QR code or open the address below from any phone or laptop on the same home Wi-Fi to edit groceries, weekly meals, kitchen timers, calendar events, and reminders—or control wall screens and type into the display.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadConnectivityInfo(true)}
            disabled={refreshing}
            className="min-h-[40px] px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.10] text-white/80 text-[13px] font-medium flex items-center gap-2 transition-colors shrink-0 self-start cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-sky-300' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Network address selector (when multiple interfaces / mDNS / origin exist) */}
        {addressOptions.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-black/30 border border-white/[0.08] w-fit max-w-full">
            {addressOptions.map((opt) => {
              const active = opt.id === activeOption.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedSourceId(opt.id)}
                  className={`min-h-[36px] px-3.5 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-400/20 text-white border border-sky-300/30'
                      : 'text-white/60 hover:text-white border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* QR Code + Address & Actions */}
        <div className="rounded-[18px] bg-black/30 border border-white/[0.08] p-4 md:p-5 flex flex-col md:flex-row items-center md:items-start gap-5">
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="group relative p-3 bg-white rounded-2xl shadow-lg shrink-0 transition-transform active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            aria-label="Enlarge Phone Companion QR Code"
            title="Tap to enlarge QR code"
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR code to open Lumina Home Phone Companion"
                className="w-36 h-36 block rounded-lg"
              />
            ) : (
              <div className="w-36 h-36 rounded-lg bg-slate-100 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-slate-500" />
              </div>
            )}
            <span className="mt-2 flex items-center justify-center gap-1 text-[11.5px] font-medium text-slate-600 group-hover:text-slate-900">
              <Maximize2 className="w-3 h-3" />
              <span>Tap to enlarge</span>
            </span>
          </button>

          <div className="min-w-0 flex-1 w-full space-y-4">
            <div className="space-y-1.5">
              <div className="text-[12px] font-medium text-white/50">
                Phone Companion Address ({activeOption.label})
              </div>
              <div className="px-4 py-3 rounded-2xl bg-white/[0.05] border border-white/[0.10] font-mono text-[14px] text-sky-300 break-all select-all">
                {companionUrl}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleCopy('companion-main', companionUrl)}
                className="min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white text-[13.5px] font-medium flex items-center gap-2 transition-colors cursor-pointer"
              >
                {copiedKey === 'companion-main' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Copied Address</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-sky-300" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>

              <a
                href="/remote"
                className="min-h-[44px] px-4 rounded-full bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/35 text-white text-[13.5px] font-medium flex items-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-sky-300" />
                <span>Open Phone Companion</span>
              </a>

              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="min-h-[44px] px-4 rounded-full bg-white/[0.05] hover:bg-white/[0.10] border border-white/[0.09] text-white/80 hover:text-white text-[13.5px] font-medium flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Maximize2 className="w-4 h-4 text-white/65" />
                <span>Enlarge QR</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-2 border-t border-white/[0.07] text-[12.5px] text-white/62">
              <div>• Switch wall screens, Screen Saver &amp; Party Mode</div>
              <div>• Edit groceries, weekly meals &amp; kitchen timers live</div>
              <div>• Add wall calendar events &amp; household reminders</div>
              <div>• Toggle Home Bar, auto-dimming &amp; Pi remote typing</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Direct Local Access Links */}
      <section className="space-y-2.5">
        <h4 className="px-2 text-[13px] font-medium text-white/55">
          Local Access Addresses
        </h4>
        <div className="hig-content-surface rounded-[20px] overflow-hidden divide-y divide-white/[0.08]">
          {[
            {
              key: 'link-remote',
              label: 'Phone Companion',
              description: 'Mobile-friendly household editor, wall remote, and keyboard.',
              url: companionUrl,
              href: '/remote',
              icon: Smartphone,
            },
            {
              key: 'link-display',
              label: 'Wall Display',
              description: 'Primary full-screen ambient Home display.',
              url: displayUrl,
              href: '/display',
              icon: Monitor,
            },
            {
              key: 'link-admin',
              label: 'Settings Dashboard',
              description: 'Full desktop configuration dashboard.',
              url: adminUrl,
              href: '/admin',
              icon: Settings,
            },
            ...(mdnsCompanionUrl
              ? [
                  {
                    key: 'link-mdns',
                    label: 'Bonjour / mDNS Address',
                    description: 'Works on iPhone, iPad, and Mac without remembering the IP address.',
                    url: mdnsCompanionUrl,
                    href: null as string | null,
                    icon: Globe,
                  },
                ]
              : []),
          ].map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.key}
                className="min-h-[68px] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/[0.06] text-sky-300 border border-white/[0.08] flex items-center justify-center shrink-0">
                    <Icon className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-white leading-snug">
                      {row.label}
                    </div>
                    <div className="font-mono text-[12.5px] text-sky-300/90 truncate mt-0.5">
                      {row.url}
                    </div>
                    <p className="text-[12px] text-white/45 mt-0.5 leading-snug">
                      {row.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleCopy(row.key, row.url)}
                    className="min-h-[40px] px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.10] text-white/85 text-[12.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedKey === row.key ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-white/70" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  {row.href && (
                    <a
                      href={row.href}
                      className="min-h-[40px] px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.10] text-white/85 text-[12.5px] font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-sky-300" />
                      <span>Open</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Device Network & Live Sync */}
      <section className="space-y-2.5">
        <h4 className="px-2 text-[13px] font-medium text-white/55">
          Network &amp; Live Sync
        </h4>
        <div className="hig-content-surface rounded-[20px] overflow-hidden divide-y divide-white/[0.08]">
          {/* Hostname & Port */}
          <div className="min-h-[58px] px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/[0.05] text-white/70 border border-white/[0.07] flex items-center justify-center shrink-0">
                <Wifi className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-medium text-white">Device Hostname</div>
                <div className="text-[12.5px] text-white/48">Local network identity and web port</div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[13.5px] font-mono text-white/90">
                {loading ? 'Loading…' : systemInfo?.hostname || 'localhost'}
              </div>
              <div className="text-[12px] text-white/45 hig-tabular">Port {currentPort}</div>
            </div>
          </div>

          {/* Live Sync Status */}
          <div className="min-h-[58px] px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/[0.05] text-white/70 border border-white/[0.07] flex items-center justify-center shrink-0">
                <Radio className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-medium text-white">Real-Time Wall Sync</div>
                <div className="text-[12.5px] text-white/48">
                  Changes from the Phone Companion push immediately via local events
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[13.5px] font-medium text-emerald-300">
                {remoteState ? 'Active' : 'Ready'}
              </div>
              {remoteState?.activeTab && (
                <div className="text-[12px] text-white/45 capitalize">
                  Screen: {remoteState.activeTab.replace('-', ' ')}
                </div>
              )}
            </div>
          </div>

          {/* LAN Privacy Note */}
          <div className="min-h-[58px] px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/[0.05] text-white/70 border border-white/[0.07] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-medium text-white">Local Network Only</div>
                <div className="text-[12.5px] text-white/48">
                  Remote wall commands and Raspberry Pi keyboard endpoints only accept requests from devices on your home Wi-Fi
                </div>
              </div>
            </div>
            <span className="text-[12.5px] font-medium text-white/65 shrink-0">LAN Protected</span>
          </div>

          {/* Detected Network Interfaces */}
          {(systemInfo?.networkInterfaces || []).map((iface) => {
            const key = `ip-${iface.name}-${iface.address}`;
            return (
              <div
                key={key}
                className="min-h-[58px] px-5 py-3.5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-[14px] font-medium text-white flex items-center gap-2">
                    <span>{iface.name}</span>
                    <span className="text-[12px] text-white/45 font-normal">{iface.family}</span>
                  </div>
                  <div className="font-mono text-[12.5px] text-white/65 mt-0.5">{iface.address}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(key, iface.address)}
                  className="min-h-[38px] px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-white/80 text-[12.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === key ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-white/65" />
                      <span>Copy IP</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Raspberry Pi Remote Keyboard Bridge */}
      <section className="space-y-2.5">
        <h4 className="px-2 text-[13px] font-medium text-white/55">
          Raspberry Pi Remote Typing Bridge
        </h4>
        <div className="hig-content-surface rounded-[20px] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-white/[0.06] text-white/75 border border-white/[0.08] flex items-center justify-center shrink-0">
                <Keyboard className="w-[18px] h-[18px]" />
              </div>
              <div>
                <div className="text-[14px] font-medium text-white">
                  System Keystroke Injection
                </div>
                <p className="text-[12.5px] text-white/50 mt-0.5">
                  Allows the Phone Companion Keyboard tab to type directly into embedded login forms on Raspberry Pi.
                </p>
              </div>
            </div>

            {piStatus && (!piStatus.hasTyper || !piStatus.hasOsk) && (
              <button
                type="button"
                onClick={handleInstallPiTools}
                disabled={installingTools}
                className="min-h-[42px] px-4 rounded-full bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/30 text-white text-[13px] font-medium flex items-center gap-2 transition-colors shrink-0 self-start sm:self-center cursor-pointer disabled:opacity-50"
              >
                {installingTools ? (
                  <Loader2 className="w-4 h-4 animate-spin text-sky-300" />
                ) : (
                  <Download className="w-4 h-4 text-sky-300" />
                )}
                <span>{installingTools ? 'Installing…' : 'Install Pi Input Tools'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="rounded-2xl bg-black/25 border border-white/[0.07] px-4 py-3">
              <div className="text-[11.5px] text-white/45">Display Session</div>
              <div className="text-[13.5px] font-medium text-white mt-0.5 capitalize">
                {loading ? 'Detecting…' : piStatus?.displayServer || 'Browser / Non-Pi'}
              </div>
            </div>
            <div className="rounded-2xl bg-black/25 border border-white/[0.07] px-4 py-3">
              <div className="text-[11.5px] text-white/45">Keystroke Tool</div>
              <div className="text-[13.5px] font-medium text-white mt-0.5 font-mono">
                {piStatus?.typerTool || 'Not detected'}
              </div>
            </div>
            <div className="rounded-2xl bg-black/25 border border-white/[0.07] px-4 py-3">
              <div className="text-[11.5px] text-white/45">Pi On-Screen Keyboard</div>
              <div className="text-[13.5px] font-medium text-white mt-0.5 font-mono">
                {piStatus?.oskTool || 'Built-in web keyboard'}
              </div>
            </div>
          </div>

          {installNotice && (
            <div
              className={`rounded-2xl px-4 py-3 text-[13px] flex items-center gap-2.5 border ${
                installNotice.type === 'ok'
                  ? 'bg-emerald-500/12 border-emerald-400/25 text-emerald-200'
                  : 'bg-amber-500/12 border-amber-400/25 text-amber-200'
              }`}
            >
              {installNotice.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              )}
              <span>{installNotice.text}</span>
            </div>
          )}
        </div>
      </section>

      {/* Enlarged QR Code Modal */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setQrModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Phone Companion QR Code"
        >
          <div
            className="hig-sheet-surface hig-sheet-enter rounded-[28px] p-6 md:p-8 max-w-md w-full text-center space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-left">
                <h3 className="text-[18px] font-semibold text-white tracking-[-0.015em]">
                  Scan with Your Phone
                </h3>
                <p className="text-[13px] text-white/55">
                  Connect to the same home Wi-Fi and point your camera
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="min-h-[44px] min-w-[44px] rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Close QR modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-white rounded-3xl p-5 inline-flex items-center justify-center shadow-2xl mx-auto">
              {largeQrDataUrl ? (
                <img
                  src={largeQrDataUrl}
                  alt="Enlarged QR code for Phone Companion"
                  className="w-64 h-64 sm:w-72 sm:h-72 block rounded-xl"
                />
              ) : (
                <div className="w-64 h-64 flex items-center justify-center">
                  <Loader2 className="w-7 h-7 animate-spin text-slate-500" />
                </div>
              )}
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-white/[0.06] border border-white/[0.10] font-mono text-[13px] text-sky-300 break-all select-all">
              {companionUrl}
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => handleCopy('qr-modal', companionUrl)}
                className="min-h-[44px] px-5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white text-[13.5px] font-medium flex items-center gap-2 transition-colors cursor-pointer"
              >
                {copiedKey === 'qr-modal' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-sky-300" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="min-h-[44px] px-5 rounded-full bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/35 text-white text-[13.5px] font-medium transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
