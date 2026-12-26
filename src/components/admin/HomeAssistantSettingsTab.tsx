import React, { useState } from 'react';
import { HomeAssistantConfig, HomeAssistantShortcut } from '../../types/config';
import {
  DEFAULT_HOME_ASSISTANT_URL,
  HA_IFRAME_CONFIG_SNIPPET,
  validateHomeAssistantBaseUrl,
  normalizeShortcutPath,
  deriveMusicAssistantUrl,
} from '../../utils/homeAssistantUrl';
import {
  Home,
  Globe,
  Plus,
  Trash2,
  RotateCcw,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  LayoutGrid,
  Info,
} from 'lucide-react';

interface HomeAssistantSettingsTabProps {
  homeAssistantConfig: HomeAssistantConfig;
  onUpdateHomeAssistantConfig: (
    updater: (prev: HomeAssistantConfig) => HomeAssistantConfig
  ) => void;
  onOpenHomeAssistant?: () => void;
}

const PRESET_SHORTCUTS: Array<{ label: string; path: string }> = [
  { label: 'Overview', path: '/lovelace/0' },
  { label: 'Energy', path: '/energy' },
  { label: 'Lights', path: '/dashboard-lights' },
  { label: 'Media', path: '/media-browser' },
];

export const HomeAssistantSettingsTab: React.FC<HomeAssistantSettingsTabProps> = ({
  homeAssistantConfig,
  onUpdateHomeAssistantConfig,
  onOpenHomeAssistant,
}) => {
  const [newLabel, setNewLabel] = useState<string>('');
  const [newPath, setNewPath] = useState<string>('');
  const [shortcutError, setShortcutError] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState<boolean>(false);

  const urlValidation = validateHomeAssistantBaseUrl(homeAssistantConfig.url);
  const shortcuts = homeAssistantConfig.shortcuts || [];

  const handleAddShortcut = (labelInput?: string, pathInput?: string) => {
    const label = (labelInput ?? newLabel).trim();
    const rawPath = (pathInput ?? newPath).trim();

    if (!label) {
      setShortcutError('Please enter a short button label (for example, Lights or Energy).');
      return;
    }

    if (shortcuts.length >= 12) {
      setShortcutError('You can save up to 12 dashboard shortcuts.');
      return;
    }

    const safePath = normalizeShortcutPath(rawPath || '/');
    const nextShortcut: HomeAssistantShortcut = {
      id: `ha-shortcut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: label.slice(0, 32),
      path: safePath,
    };

    onUpdateHomeAssistantConfig((prev) => ({
      ...prev,
      shortcuts: [...(prev.shortcuts || []), nextShortcut],
    }));

    if (labelInput === undefined) {
      setNewLabel('');
      setNewPath('');
    }
    setShortcutError(null);
  };

  const handleUpdateShortcut = (
    id: string,
    field: 'label' | 'path',
    value: string
  ) => {
    onUpdateHomeAssistantConfig((prev) => ({
      ...prev,
      shortcuts: (prev.shortcuts || []).map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleNormalizeShortcutOnBlur = (id: string) => {
    onUpdateHomeAssistantConfig((prev) => ({
      ...prev,
      shortcuts: (prev.shortcuts || []).map((item) =>
        item.id === id ? { ...item, path: normalizeShortcutPath(item.path) } : item
      ),
    }));
  };

  const handleRemoveShortcut = (id: string) => {
    onUpdateHomeAssistantConfig((prev) => ({
      ...prev,
      shortcuts: (prev.shortcuts || []).filter((item) => item.id !== id),
    }));
  };

  const handleCopySnippet = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(HA_IFRAME_CONFIG_SNIPPET);
      }
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 2200);
    } catch {
      setCopiedSnippet(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
            <Home className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Home Assistant</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Access all your Home Assistant dashboards right inside the smart display with a slim floating controls bar.
            </p>
          </div>
        </div>

        {homeAssistantConfig.enabled && onOpenHomeAssistant && (
          <button
            type="button"
            onClick={onOpenHomeAssistant}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Open Home Assistant
          </button>
        )}
      </div>

      {/* Navigation Visibility & Server URL */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Show Home Assistant in Bottom Menu Bar
            </h3>
            <p className="text-sm text-slate-400 mt-0.5">
              Enabled by default. Toggle off anytime if you want to hide the Home Assistant tab from the navigation bar.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={homeAssistantConfig.enabled}
              onChange={(e) =>
                onUpdateHomeAssistantConfig((prev) => ({
                  ...prev,
                  enabled: e.target.checked,
                }))
              }
              className="sr-only peer"
            />
            <div className="w-12 h-7 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-sky-500" />
          </label>
        </div>

        <div className="border-t border-slate-800 pt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="ha-base-url" className="text-base font-semibold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-400" />
              <span>Home Assistant URL</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdateHomeAssistantConfig((prev) => ({
                  ...prev,
                  url: DEFAULT_HOME_ASSISTANT_URL,
                }))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Default</span>
            </button>
          </div>

          <input
            id="ha-base-url"
            type="url"
            value={homeAssistantConfig.url}
            onChange={(e) =>
              onUpdateHomeAssistantConfig((prev) => ({
                ...prev,
                url: e.target.value,
              }))
            }
            placeholder={DEFAULT_HOME_ASSISTANT_URL}
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 border text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:ring-2 transition-colors ${
              urlValidation.valid
                ? 'border-slate-700 focus:border-sky-400 focus:ring-sky-500/25'
                : 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
            }`}
          />

          {urlValidation.valid ? (
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Valid address · Loads <span className="font-mono text-emerald-300">{urlValidation.normalizedUrl}</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-rose-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{urlValidation.error}</span>
            </div>
          )}

          <p className="text-xs text-slate-400">
            Examples: <code className="text-slate-300 font-mono">http://homeassistant.local:8123</code>,{' '}
            <code className="text-slate-300 font-mono">http://192.168.1.50:8123</code>, or your HTTPS Nabu Casa / reverse proxy URL. Remember to click <strong>Save Changes</strong> at the top when finished.
          </p>
        </div>
      </div>

      {/* Optional Custom Dashboard Shortcuts */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-sky-400" />
            <span>Custom Dashboard &amp; Companion Shortcuts (Optional)</span>
          </h3>
          <p className="text-sm text-slate-400 mt-0.5">
            Add direct one-tap buttons in the floating controls bar for Home Assistant dashboard paths (e.g. <code className="font-mono text-slate-300">/energy</code>) or direct add-on web UIs like Music Assistant (<code className="font-mono text-slate-300">http://homeassistant.local:8095</code>).
          </p>
        </div>

        {/* Quick Preset Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Quick add:</span>
          {PRESET_SHORTCUTS.map((preset) => (
            <button
              key={preset.path}
              type="button"
              onClick={() => handleAddShortcut(preset.label, preset.path)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-500/20 border border-slate-700 hover:border-sky-400/50 text-xs font-semibold text-slate-200 hover:text-sky-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-sky-400" />
              <span>{preset.label}</span>
              <span className="text-slate-400 font-mono text-[11px]">{preset.path}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              handleAddShortcut('Music Assistant', deriveMusicAssistantUrl(homeAssistantConfig.url))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-xs font-semibold text-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Music Assistant</span>
            <span className="text-emerald-300/80 font-mono text-[11px]">:8095</span>
          </button>
        </div>

        {/* Add Custom Shortcut Row */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-3">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => {
              setNewLabel(e.target.value);
              if (shortcutError) setShortcutError(null);
            }}
            placeholder="Button label (e.g. Music Assistant)"
            maxLength={32}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
          />
          <input
            type="text"
            value={newPath}
            onChange={(e) => {
              setNewPath(e.target.value);
              if (shortcutError) setShortcutError(null);
            }}
            placeholder="Path (/energy) or URL (http://homeassistant.local:8095)"
            maxLength={200}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
          />
          <button
            type="button"
            onClick={() => handleAddShortcut()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>

        {shortcutError && (
          <p className="text-xs text-rose-400 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{shortcutError}</span>
          </p>
        )}

        {/* Saved Shortcuts List */}
        {shortcuts.length > 0 ? (
          <div className="space-y-2.5 pt-1">
            {shortcuts.map((shortcut) => (
              <div
                key={shortcut.id}
                className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800 items-center"
              >
                <input
                  type="text"
                  value={shortcut.label}
                  onChange={(e) => handleUpdateShortcut(shortcut.id, 'label', e.target.value)}
                  aria-label="Shortcut label"
                  maxLength={32}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm font-medium text-white focus:outline-none focus:border-sky-400"
                />
                <input
                  type="text"
                  value={shortcut.path}
                  onChange={(e) => handleUpdateShortcut(shortcut.id, 'path', e.target.value)}
                  onBlur={() => handleNormalizeShortcutOnBlur(shortcut.id)}
                  aria-label="Shortcut dashboard path"
                  maxLength={200}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-sm font-mono text-sky-200 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveShortcut(shortcut.id)}
                  aria-label={`Remove ${shortcut.label} shortcut`}
                  className="min-w-[40px] min-h-[40px] rounded-lg bg-slate-900 hover:bg-rose-500/20 border border-slate-700/80 hover:border-rose-400/40 text-slate-400 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            No custom dashboard shortcuts configured yet — the floating controls bar will stay ultra-compact with Home and Reload buttons.
          </p>
        )}
      </div>

      {/* Built-in Home Assistant Setup & Music Assistant Guide */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-white">
              Setup Tips (Embedding &amp; Music Assistant)
            </h3>
            <p className="text-sm text-slate-400">
              <strong className="text-slate-200">Allowing iframes:</strong> In current versions of Home Assistant, toggle iframe embedding under{' '}
              <span className="text-sky-300 font-medium">Settings → System → Network</span> (older installations used the{' '}
              <code className="text-amber-300 font-mono">configuration.yaml</code> snippet below).
            </p>
            <p className="text-sm text-slate-400">
              <strong className="text-slate-200">Fixing Music Assistant 401 Unauthorized:</strong> Home Assistant Ingress add-ons use cross-site session cookies that Chromium blocks inside an iframe. Click{' '}
              <span className="text-emerald-300 font-medium">+ Music Assistant :8095</span> above to open Music Assistant directly on port 8095 (and make sure the web server port is exposed in Music Assistant’s add-on Network settings).
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex items-start justify-between gap-4">
          <pre className="text-sm font-mono text-emerald-300 leading-relaxed overflow-x-auto">
            {HA_IFRAME_CONFIG_SNIPPET}
          </pre>
          <button
            type="button"
            onClick={handleCopySnippet}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedSnippet ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-sky-300" />
                <span>Copy YAML</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
