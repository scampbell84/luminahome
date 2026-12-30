import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { APP_VERSION, RELEASE_NOTES, ReleaseNote } from '../../constants/version';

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

export const AboutSection: React.FC<AboutSectionProps> = ({ onNavigateToSystem }) => {
  const [versionData, setVersionData] = useState<VersionData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [expandedVersion, setExpandedVersion] = useState<string>(RELEASE_NOTES[0]?.version || `v${APP_VERSION}`);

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

  const notesList: ReleaseNote[] =
    versionData?.releaseNotes && versionData.releaseNotes.length > 0
      ? versionData.releaseNotes
      : RELEASE_NOTES;

  const activeRelease: ReleaseNote =
    versionData?.currentRelease || notesList[0] || {
      version: currentTag,
      releaseDate: 'December 2026',
      title: 'Ambient Home Polish, Floating Live Now Playing, Phone Companion & Smart Auto-Dimming',
      highlights: [],
      details: [],
    };

  const handleCopyDiagnostics = () => {
    const text = [
      `Lumina Home Kiosk Diagnostics`,
      `Version: ${currentTag}`,
      `Build Number: #${buildNumber}`,
      `Build Time: ${versionData?.buildTime || 'N/A'}`,
      `Git: ${gitBranch}@${gitCommit}`,
      `Node Runtime: ${versionData?.nodeVersion || process.version || 'Node.js'}`,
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
          <div className="w-12 h-12 rounded-2xl bg-sky-400/15 border border-sky-300/25 flex items-center justify-center text-sky-300 shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3 className="text-xl font-semibold text-white tracking-tight">Lumina Home</h3>
              <span className="text-sm font-medium text-sky-300 hig-tabular">{currentTag}</span>
            </div>
            <p className="text-sm text-white/60 mt-1 max-w-xl leading-relaxed">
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

      {/* 2. Build Metadata */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-300/25 flex items-center justify-center text-emerald-300 shrink-0">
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

      {/* 3. Current Release Highlights */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 space-y-4">
        <div className="border-b border-white/[0.08] pb-3.5">
          <p className="text-xs text-sky-300 font-medium hig-tabular">
            Current Release · {activeRelease.version} · {activeRelease.releaseDate}
          </p>
          <h3 className="text-base sm:text-lg font-semibold text-white tracking-tight mt-0.5">
            {activeRelease.title}
          </h3>
        </div>

        {activeRelease.highlights && activeRelease.highlights.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {activeRelease.highlights.map((h, i) => (
              <div
                key={i}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-start gap-2.5"
              >
                <Check className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-white/85 leading-snug">{h}</span>
              </div>
            ))}
          </div>
        )}

        {activeRelease.details && activeRelease.details.length > 0 && (
          <ul className="space-y-2 text-xs sm:text-sm text-white/70 pt-1">
            {activeRelease.details.map((d, i) => (
              <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-sky-300 shrink-0 mt-0.5">·</span>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 4. Full Release History Accordion */}
      <div className="hig-content-surface rounded-[20px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-sky-300" />
            <h3 className="text-base font-semibold text-white">Release History</h3>
          </div>
          <span className="text-xs text-white/45 hig-tabular">{notesList.length} releases</span>
        </div>

        <div className="rounded-2xl bg-white/[0.02] border border-white/[0.08] divide-y divide-white/[0.07] overflow-hidden">
          {notesList.map((note) => {
            const isExpanded = expandedVersion === note.version;
            const isCurrentRelease =
              note.version === currentTag || note.version === `v${currentVersion}` || note.isCurrent;

            return (
              <div key={note.version}>
                <button
                  type="button"
                  onClick={() => setExpandedVersion(isExpanded ? '' : note.version)}
                  className="w-full min-h-[56px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-sm font-semibold hig-tabular ${isCurrentRelease ? 'text-sky-300' : 'text-white/75'}`}>
                        {note.version}
                      </span>
                      <span className="text-sm font-medium text-white truncate">{note.title}</span>
                    </div>
                    <span className="text-xs text-white/45 hig-tabular block mt-0.5">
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
                            <span className="text-sky-300 shrink-0">·</span>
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
