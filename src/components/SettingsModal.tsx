import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  BrowserSettings,
  SearchEngineId,
  ZoomPercent,
} from '../core/browserTypes';
import { IPHONE_SAFARI_USER_AGENT } from '../core/browserUtils';

interface SettingsModalProps {
  open: boolean;
  settings: BrowserSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onClearHistory: () => void;
  onResetSettings: () => void;
}

const SEARCH_ENGINES: { id: SearchEngineId; label: string }[] = [
  { id: 'live', label: 'Built-in Live' },
  { id: 'duckduckgo', label: 'DuckDuckGo' },
  { id: 'google', label: 'Google' },
  { id: 'bing', label: 'Bing' },
];

const ZOOM_LEVELS: ZoomPercent[] = [85, 100, 115, 125];

export function SettingsModal({
  open,
  settings,
  onClose,
  onUpdateSettings,
  onClearHistory,
  onResetSettings,
}: SettingsModalProps) {
  const [clearedBanner, setClearedBanner] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Browser Settings"
    >
      <div
        className="w-full max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-3xl bg-[#0e1016] border border-white/12 shadow-2xl flex flex-col text-zinc-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-base font-display font-bold text-white">
            Browser Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 space-y-5 ios-scroll-hide">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-zinc-400 px-1">
              Toolbar &amp; Layout
            </h3>
            <div className="rounded-2xl bg-[#141720] border border-white/10 divide-y divide-white/10">
              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white">
                    Address bar position
                  </p>
                  <p className="text-xs text-zinc-400">
                    {settings.toolbarPosition === 'bottom'
                      ? 'Bottom (iPhone Liquid Glass)'
                      : 'Top (Chrome Classic)'}
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-black/30">
                  {(['bottom', 'top'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => onUpdateSettings({ toolbarPosition: pos })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        settings.toolbarPosition === pos
                          ? 'bg-sky-500 text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {pos === 'bottom' ? 'Bottom' : 'Top'}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.autoHideToolbar}
                onClick={() =>
                  onUpdateSettings({ autoHideToolbar: !settings.autoHideToolbar })
                }
                className="w-full p-3.5 flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <p className="text-sm font-medium text-white">
                    Auto-hide toolbar on scroll
                  </p>
                  <p className="text-xs text-zinc-400">
                    Collapse bar when scrolling down
                  </p>
                </div>
                <span
                  className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    settings.autoHideToolbar ? 'bg-sky-500' : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      settings.autoHideToolbar ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-zinc-400 px-1">
              Search Engine
            </h3>
            <div className="rounded-2xl bg-[#141720] border border-white/10 p-3 flex flex-wrap gap-2">
              {SEARCH_ENGINES.map((eng) => {
                const active = settings.searchEngine === eng.id;
                return (
                  <button
                    key={eng.id}
                    type="button"
                    onClick={() => onUpdateSettings({ searchEngine: eng.id })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                        : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    {eng.label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-zinc-400 px-1">
              iPhone Safari Environment
            </h3>
            <div className="rounded-2xl bg-[#141720] border border-white/10 divide-y divide-white/10">
              <button
                type="button"
                role="switch"
                aria-checked={settings.userAgentMode === 'iphone'}
                onClick={() =>
                  onUpdateSettings({
                    userAgentMode:
                      settings.userAgentMode === 'iphone' ? 'desktop' : 'iphone',
                  })
                }
                className="w-full p-3.5 flex items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">
                    Identify as iPhone Safari
                  </p>
                  <p className="text-xs text-zinc-400 font-mono-tabular truncate">
                    {settings.userAgentMode === 'iphone'
                      ? IPHONE_SAFARI_USER_AGENT
                      : 'Using Desktop Chrome User-Agent'}
                  </p>
                </div>
                <span
                  className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    settings.userAgentMode === 'iphone'
                      ? 'bg-sky-500'
                      : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      settings.userAgentMode === 'iphone'
                        ? 'translate-x-4'
                        : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>

              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-white">Page Zoom</p>
                  <p className="text-xs text-zinc-400">Scale viewport density</p>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-black/30">
                  {ZOOM_LEVELS.map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => onUpdateSettings({ zoomPercent: z })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold font-mono-tabular transition-colors whitespace-nowrap shrink-0 ${
                        settings.zoomPercent === z
                          ? 'bg-sky-500 text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {z}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold text-zinc-400 px-1">
              Privacy &amp; Data
            </h3>
            <div className="rounded-2xl bg-[#141720] border border-white/10 divide-y divide-white/10">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setClearedBanner(true);
                  window.setTimeout(() => setClearedBanner(false), 2000);
                }}
                className="w-full p-3.5 text-left text-sm font-semibold text-rose-400 hover:bg-white/[0.04] transition-colors"
              >
                {clearedBanner
                  ? 'Browsing History Cleared'
                  : 'Clear Browsing History & Cache'}
              </button>
              <button
                type="button"
                onClick={onResetSettings}
                className="w-full p-3.5 text-left text-sm font-medium text-zinc-200 hover:bg-white/[0.04] transition-colors"
              >
                Reset Browser Settings to Defaults
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
