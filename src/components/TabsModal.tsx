import React from 'react';
import { EyeOff, Globe, Plus, X } from 'lucide-react';
import { BrowserTab } from '../core/browserTypes';
import { formatDisplayHost } from '../core/browserUtils';

interface TabsModalProps {
  open: boolean;
  tabs: BrowserTab[];
  activeTabId: string;
  onClose: () => void;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: (incognito?: boolean) => void;
  onCloseAllTabs: () => void;
}

export function TabsModal({
  open,
  tabs,
  activeTabId,
  onClose,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onCloseAllTabs,
}: TabsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07080c]/95 backdrop-blur-xl flex flex-col text-zinc-100"
      role="dialog"
      aria-modal="true"
      aria-label="Tabs Switcher"
    >
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
        <h2 className="text-lg font-display font-bold text-white">
          {tabs.length} {tabs.length === 1 ? 'Tab' : 'Tabs'}
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onNewTab(true);
              onClose();
            }}
            aria-label="New Incognito Tab"
            className="min-w-[44px] min-h-[44px] rounded-full bg-violet-500/15 border border-violet-400/35 text-violet-300 hover:bg-violet-500/25 flex items-center justify-center transition-colors"
          >
            <EyeOff className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onNewTab(false);
              onClose();
            }}
            className="min-h-[44px] px-4 rounded-full bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Tab
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="mx-auto max-w-5xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                className={`rounded-2xl overflow-hidden border flex flex-col min-h-[164px] transition-colors ${
                  tab.incognito ? 'bg-[#181426]' : 'bg-[#12141a]'
                } ${
                  isActive
                    ? 'border-sky-400 ring-1 ring-sky-400/40'
                    : 'border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2 px-3 py-2 bg-white/[0.04] border-b border-white/10">
                  {tab.incognito ? (
                    <EyeOff className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                  ) : (
                    <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab(tab.id);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left text-xs font-semibold text-zinc-100 truncate py-1"
                  >
                    {tab.title || formatDisplayHost(tab.url)}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCloseTab(tab.id)}
                    aria-label={`Close ${tab.title || formatDisplayHost(tab.url)}`}
                    className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectTab(tab.id);
                    onClose();
                  }}
                  className="flex-1 p-3 text-left flex flex-col justify-between hover:bg-white/[0.02] transition-colors"
                >
                  <p className="text-xs text-zinc-400 break-all line-clamp-3 font-mono-tabular">
                    {tab.url}
                  </p>
                  <span className="text-[11px] font-medium text-zinc-500">
                    {isActive ? 'Active tab' : 'Tap to switch'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 py-3 border-t border-white/10 bg-[#0b0d12]">
        <button
          type="button"
          onClick={onCloseAllTabs}
          className="min-h-[44px] px-3 text-sm font-semibold text-rose-400 hover:text-rose-300 transition-colors"
        >
          Close All
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-5 rounded-full bg-white/10 hover:bg-white/15 text-sm font-semibold text-white transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
