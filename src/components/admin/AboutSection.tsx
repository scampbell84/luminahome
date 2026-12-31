import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Layers,
  Wrench,
  GitBranch,
} from 'lucide-react';
import {
  APP_VERSION,
  RELEASE_NOTES,
  ReleaseNote,
  ReleaseChangeType,
  VERSIONING_POLICY,
  inferReleaseChangeType,
} from '../../constants/version';
import { JEWEL_TONES } from '../../utils/iconTones';

export interface VersionData {
  appName?: string;
  version: string;
  versionTag?: string;
  buildNumber?: number;
  buildTime?: string;
  buildDate?: string;
  gitCommit?: string;
  gitBranch?: string;
  nodeVersion?: string;
  releaseDate?: string;
  currentRelease?: ReleaseNote;
  releaseNotes?: ReleaseNote[];
}

interface AboutSectionProps {
  onNavigateToSystem?: () => void;
}

const CHANGE_TYPE_META: Record<
  ReleaseChangeType,
  {
    shortLabel: string;
    tone: (typeof JEWEL_TONES)[keyof typeof JEWEL_TONES];
    icon: React.ReactNode;
  }
> = {
  major: {
    shortLabel: 'Major',
    tone: JEWEL_TONES.violet,
    icon: <Layers className="w-3.5 h-3.5" />,
  },
  feature: {
    shortLabel: 'Feature',
    tone: JEWEL_TONES.sky,
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  fix: {
    shortLabel: 'Fix',
    tone: JEWEL_TONES.emerald,
    icon: <Wrench className="w-3.5 h-3.5" />,
  },
};

export const AboutSection: React.FC<AboutSectionProps> = ({ onNavigateToSystem }) => {
  const [versionData, setVersionData] = useState<VersionData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [expandedVersion, setExpandedVersion] = useState<string>(RELEASE_NOTES[0]?.version || `v${APP_VERSION}`);
  const [filterType, setFilterType] = useState<'all' | ReleaseChangeType>('all');

  const fetchVersionInfo = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/version', {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data: VersionData = await res.json();
        setVersionData(data);
        if (data.releaseNotes && data.releaseNotes.length > 0) {
          setExpandedVersion(data.releaseNotes[0].version);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch /api/version, falling back to static config:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVersionInfo();
  }, []);

  const currentVersion = versionData?.version || APP_VERSION;
  const currentTag = versionData?.versionTag || `v${currentVersion}`;
  const buildNumber = versionData?.buildNumber ?? 1;
  const buildDateFormatted = versionData?.buildDate || RELEASE_NOTES[0]?.releaseDate || 'December 2026';
  const gitCommit = versionData?.gitCommit || 'latest';
  const gitBranch = versionData?.gitBranch || 'main';

  const notesList: ReleaseNote[] = useMemo(() => {
    const raw =
      versionData?.releaseNotes && versionData.releaseNotes.length > 0
        ? versionData.releaseNotes
        : RELEASE_NOTES;
    return raw.map((note) => ({
      ...note,
      changeType: inferReleaseChangeType(note.version, note.changeType),
    }));
  }, [versionData]);

  const activeRelease: ReleaseNote = useMemo(() => {
    const base =
      versionData?.currentRelease ||
      notesList[0] || {
        version: currentTag,
        releaseDate: 'December 2026',
        changeType: inferReleaseChangeType(currentTag),
        title: 'Lumina Home Update',
        highlights: [],
        details: [],
      };
    return {
      ...base,
      changeType: inferReleaseChangeType(base.version, base.changeType),
    };
  }, [versionData, notesList, currentTag]);

  const releaseCounts = useMemo(() => {
    return notesList.reduce(
      (acc, note) => {
        const t = inferReleaseChangeType(note.version, note.changeType);
        acc[t] += 1;
        return acc;
      },
      { major: 0, feature: 0, fix: 0 } as Record<ReleaseChangeType, number>
    );
  }, [notesList]);

  const filteredNotes = useMemo(() => {
    if (filterType === 'all') return notesList;
    return notesList.filter((n) => inferReleaseChangeType(n.version, n.changeType) === filterType);
  }, [notesList, filterType]);

  const activeTypeMeta = CHANGE_TYPE_META[activeRelease.changeType];

  const handleCopyDiagnostics = () => {
    const text = [
      `Lumina Home Kiosk Diagnostics`,
      `Version: ${currentTag} (${VERSIONING_POLICY[activeRelease.changeType].label})`,
      `Build Number: #${buildNumber}`,
      `Build Time: ${versionData?.buildTime || 'N/A'}`,
      `Git: ${gitBranch}@${gitCommit}`,
      `Node Runtime: ${versionData?.nodeVersion || 'Node.js'}`,
      `Platform: Web SPA / Linux Host`,
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* 1. Application Identity Card */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${JEWEL_TONES.violet.badge}`}>
            <Sparkles className="w-6 h-6" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-xl font-semibold text-white tracking-tight">Lumina Home</h3>
              <span className="text-sm font-semibold text-sky-300 hig-tabular">{currentTag}</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${activeTypeMeta.tone.badge}`}
              >
                {activeTypeMeta.icon}
                <span>{VERSIONING_POLICY[activeRelease.changeType].label}</span>
              </span>
            </div>
            <p className="text-sm text-white/60 mt-1.5 max-w-xl leading-relaxed">
              Ambient family wall display built for always-on coordination, circadian comfort, and touch-first interaction.
            </p>
            <p className="text-xs text-white/45 mt-3 hig-tabular flex items-center gap-2 flex-wrap">
              <span>Build #{buildNumber}</span>
              <span className="text-white/25">·</span>
              <span>{buildDateFormatted}</span>
              <span className="text-white/25">·</span>
              <span>
                {gitBranch} ({gitCommit})
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-row md:flex-col gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyDiagnostics}
            className="min-h-[44px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white/90 text-sm font-medium flex items-center justify-center gap-2 border border-white/[0.1] transition-colors cursor-pointer whitespace-nowrap"
            title="Copy version diagnostics to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-white/60" />
                <span>Copy Diagnostics</span>
              </>
            )}
          </button>

          {onNavigateToSystem && (
            <button
              type="button"
              onClick={onNavigateToSystem}
              className="min-h-[44px] px-4 rounded-full bg-sky-400/15 hover:bg-sky-400/25 text-sky-200 border border-sky-300/25 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>System Health</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Semantic Versioning & Change Classification */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.indigo.badge}`}>
              <GitBranch className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">Versioning & Change Classification</h3>
              <p className="text-xs text-white/55 mt-0.5">
                Every update increments the version number according to its change scope
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(['major', 'feature', 'fix'] as ReleaseChangeType[]).map((tierKey) => {
            const tier = VERSIONING_POLICY[tierKey];
            const meta = CHANGE_TYPE_META[tierKey];
            return (
              <div
                key={tierKey}
                className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${meta.tone.badge}`}>
                    {meta.icon}
                  </div>
                  <span className={`text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full hig-tabular ${meta.tone.badge}`}>
                    {tier.incrementExample}
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">{tier.label}</h4>
                    <span className="text-xs text-white/45 hig-tabular">{releaseCounts[tierKey]}</span>
                  </div>
                  <p className="text-xs text-white/60 mt-1 leading-relaxed">{tier.summary}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Build Metadata */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.emerald.badge}`}>
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">Build Metadata</h3>
              <p className="text-xs text-white/55 mt-0.5">
                Synchronized from local <code className="text-sky-300 font-mono">version.json</code>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchVersionInfo}
            disabled={loading}
            className="min-h-[40px] px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.1] text-white/85 text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors self-start sm:self-auto cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-sky-300' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-sm hig-tabular">
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
            <span className="text-xs text-white/45 block">Target Artifact</span>
            <span className="text-sm font-medium text-sky-300 font-mono mt-1 block">/version.json</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
            <span className="text-xs text-white/45 block">Build Cycle</span>
            <span className="text-sm font-medium text-white mt-1 block">Build #{buildNumber}</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
            <span className="text-xs text-white/45 block">Build Timestamp</span>
            <span className="text-sm font-medium text-white/85 mt-1 block truncate" title={versionData?.buildTime}>
              {versionData?.buildTime ? new Date(versionData.buildTime).toUTCString() : 'Active'}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Current Release Highlights */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 space-y-4">
        <div className="border-b border-white/[0.08] pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className={`text-xs font-medium hig-tabular ${activeTypeMeta.tone.text}`}>
              Current Release · {activeRelease.version} · {activeRelease.releaseDate}
            </p>
            <h3 className="text-base sm:text-lg font-semibold text-white tracking-tight mt-0.5">
              {activeRelease.title}
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium self-start sm:self-center shrink-0 ${activeTypeMeta.tone.badge}`}
          >
            {activeTypeMeta.icon}
            <span>{activeTypeMeta.shortLabel}</span>
          </span>
        </div>

        {activeRelease.highlights && activeRelease.highlights.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {activeRelease.highlights.map((h, i) => (
              <div
                key={i}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-start gap-2.5"
              >
                <Check className={`w-4 h-4 shrink-0 mt-0.5 ${activeTypeMeta.tone.icon}`} />
                <span className="text-xs sm:text-sm text-white/85 leading-snug">{h}</span>
              </div>
            ))}
          </div>
        )}

        {activeRelease.details && activeRelease.details.length > 0 && (
          <ul className="space-y-2 text-xs sm:text-sm text-white/70 pt-1">
            {activeRelease.details.map((d, i) => (
              <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                <span className={`shrink-0 mt-0.5 ${activeTypeMeta.tone.text}`}>·</span>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 5. Full Release History Accordion */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${JEWEL_TONES.sky.badge}`}>
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Release History</h3>
              <p className="text-xs text-white/45 hig-tabular">{filteredNotes.length} of {notesList.length} releases</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'major', label: 'Major' },
                { id: 'feature', label: 'Feature' },
                { id: 'fix', label: 'Fix' },
              ] as const
            ).map((opt) => {
              const isSelected = filterType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterType(opt.id)}
                  className={`min-h-[34px] px-3 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                    isSelected
                      ? opt.id === 'all'
                        ? 'bg-white/[0.15] border-white/25 text-white'
                        : CHANGE_TYPE_META[opt.id].tone.activeSurface
                      : 'bg-white/[0.04] border-white/[0.08] text-white/60 hover:text-white/90 hover:bg-white/[0.08]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.08] divide-y divide-white/[0.07] overflow-hidden">
          {filteredNotes.map((note) => {
            const isExpanded = expandedVersion === note.version;
            const isCurrentRelease =
              note.version === currentTag || note.version === `v${currentVersion}` || note.isCurrent;
            const noteType = inferReleaseChangeType(note.version, note.changeType);
            const noteMeta = CHANGE_TYPE_META[noteType];

            return (
              <div key={note.version}>
                <button
                  type="button"
                  onClick={() => setExpandedVersion(isExpanded ? '' : note.version)}
                  className="w-full min-h-[56px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-sm font-semibold hig-tabular ${isCurrentRelease ? 'text-sky-300' : 'text-white/80'}`}>
                        {note.version}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${noteMeta.tone.badge}`}
                      >
                        {noteMeta.icon}
                        <span>{noteMeta.shortLabel}</span>
                      </span>
                      <span className="text-sm font-medium text-white truncate">{note.title}</span>
                    </div>
                    <span className="text-xs text-white/45 hig-tabular block mt-1">
                      {note.releaseDate}
                      {isCurrentRelease ? ' · Installed' : ''}
                    </span>
                  </div>

                  <div className="text-white/45 shrink-0">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] bg-white/[0.015] space-y-3">
                    {note.highlights && note.highlights.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {note.highlights.map((h, idx) => (
                          <span
                            key={idx}
                            className="text-xs text-white/80 bg-white/[0.05] px-2.5 py-1 rounded-lg border border-white/[0.08]"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                    )}

                    {note.details && note.details.length > 0 && (
                      <ul className="space-y-1.5 text-xs text-white/65">
                        {note.details.map((d, idx) => (
                          <li key={idx} className="flex items-start gap-2 leading-relaxed">
                            <span className={`shrink-0 ${noteMeta.tone.text}`}>·</span>
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
