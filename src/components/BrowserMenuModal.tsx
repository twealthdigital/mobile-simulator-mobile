import React, { useState } from 'react';
import {
  Aperture,
  ArrowRight,
  Bookmark,
  Check,
  Code2,
  Copy,
  EyeOff,
  FileText,
  FlaskConical,
  History,
  Home,
  Monitor,
  PanelTop,
  PlusCircle,
  RotateCw,
  Settings,
  Smartphone,
  Star,
} from 'lucide-react';
import { UserAgentMode } from '../core/browserTypes';
import { DEFAULT_HOME_URL } from '../core/browserUtils';

interface BrowserMenuModalProps {
  open: boolean;
  currentUrl: string;
  canGoForward: boolean;
  isBookmarked: boolean;
  userAgentMode: UserAgentMode;
  toolbarPosition: 'bottom' | 'top';
  onClose: () => void;
  onForward: () => void;
  onReload: () => void;
  onToggleBookmark: () => void;
  onNewTab: (incognito?: boolean) => void;
  onOpenBookmarks: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onToggleUserAgent: () => void;
  onToggleToolbarPosition: () => void;
  onNavigate: (url: string) => void;
}

export function BrowserMenuModal({
  open,
  currentUrl,
  canGoForward,
  isBookmarked,
  userAgentMode,
  toolbarPosition,
  onClose,
  onForward,
  onReload,
  onToggleBookmark,
  onNewTab,
  onOpenBookmarks,
  onOpenHistory,
  onOpenSettings,
  onToggleUserAgent,
  onToggleToolbarPosition,
  onNavigate,
}: BrowserMenuModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const isHome = currentUrl === DEFAULT_HOME_URL;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
        onClose();
      }, 600);
    } catch {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Browser Menu"
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-[#12141a] border border-white/12 shadow-2xl overflow-hidden text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Chrome-style Top Quick Action Strip */}
        <div className="grid grid-cols-5 gap-1 p-2.5 bg-white/[0.03] border-b border-white/10">
          <button
            type="button"
            disabled={!canGoForward}
            onClick={() => {
              onForward();
              onClose();
            }}
            aria-label="Forward"
            className="min-h-[44px] rounded-2xl flex items-center justify-center hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ArrowRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            disabled={isHome}
            onClick={() => {
              onToggleBookmark();
              onClose();
            }}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark page'}
            className="min-h-[44px] rounded-2xl flex items-center justify-center hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <Star
              className={`w-5 h-5 ${
                isBookmarked ? 'fill-sky-400 text-sky-400' : 'text-zinc-100'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy current URL"
            className="min-h-[44px] rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors"
          >
            {copied ? (
              <Check className="w-5 h-5 text-emerald-400" />
            ) : (
              <Copy className="w-5 h-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate(DEFAULT_HOME_URL);
              onClose();
            }}
            aria-label="Go to Start Page"
            className="min-h-[44px] rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors"
          >
            <Home className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              onReload();
              onClose();
            }}
            aria-label="Reload page"
            className="min-h-[44px] rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors"
          >
            <RotateCw className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-2 space-y-1 ios-scroll-hide">
          <MenuAction
            icon={<PlusCircle className="w-4 h-4 text-sky-400" />}
            label="New Tab"
            onClick={() => {
              onNewTab(false);
              onClose();
            }}
          />
          <MenuAction
            icon={<EyeOff className="w-4 h-4 text-violet-400" />}
            label="New Incognito Tab"
            onClick={() => {
              onNewTab(true);
              onClose();
            }}
          />

          <div className="my-1.5 border-t border-white/10" />

          <MenuAction
            icon={<Bookmark className="w-4 h-4 text-zinc-300" />}
            label="Bookmarks"
            onClick={() => {
              onClose();
              onOpenBookmarks();
            }}
          />
          <MenuAction
            icon={<History className="w-4 h-4 text-zinc-300" />}
            label="History"
            onClick={() => {
              onClose();
              onOpenHistory();
            }}
          />

          <div className="my-1.5 border-t border-white/10" />

          <button
            type="button"
            onClick={onToggleUserAgent}
            role="switch"
            aria-checked={userAgentMode === 'desktop'}
            className="w-full min-h-[52px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 hover:bg-white/[0.06] transition-colors text-left"
          >
            <span className="flex items-center gap-3 min-w-0">
              {userAgentMode === 'desktop' ? (
                <Monitor className="w-4 h-4 text-sky-400 shrink-0" />
              ) : (
                <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
              )}
              <span className="min-w-0">
                <span className="block text-sm font-medium text-zinc-100">
                  Desktop site
                </span>
                <span className="block text-xs text-zinc-400 truncate">
                  {userAgentMode === 'desktop'
                    ? 'Chrome Desktop User-Agent'
                    : 'iPhone 18 Safari Mobile UA'}
                </span>
              </span>
            </span>
            <span
              className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                userAgentMode === 'desktop' ? 'bg-sky-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  userAgentMode === 'desktop' ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleToolbarPosition}
            role="switch"
            aria-checked={toolbarPosition === 'top'}
            className="w-full min-h-[52px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 hover:bg-white/[0.06] transition-colors text-left"
          >
            <span className="flex items-center gap-3 min-w-0">
              <PanelTop className="w-4 h-4 text-zinc-300 shrink-0" />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-zinc-100">
                  Address bar at top
                </span>
                <span className="block text-xs text-zinc-400 truncate">
                  {toolbarPosition === 'top'
                    ? 'Chrome top omnibox'
                    : 'iPhone bottom Liquid Glass'}
                </span>
              </span>
            </span>
            <span
              className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                toolbarPosition === 'top' ? 'bg-sky-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  toolbarPosition === 'top' ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <div className="my-1.5 border-t border-white/10" />

          <p className="px-3 pt-1 pb-0.5 text-[11px] font-semibold text-zinc-500">
            Built-in Destinations
          </p>
          <MenuAction
            icon={<FlaskConical className="w-4 h-4 text-sky-400" />}
            label="Touch & Input Lab"
            subtitle="sim://lab"
            onClick={() => {
              onNavigate('sim://lab');
              onClose();
            }}
          />
          <MenuAction
            icon={<Aperture className="w-4 h-4 text-amber-300" />}
            label="Titanium Studio"
            subtitle="sim://shop"
            onClick={() => {
              onNavigate('sim://shop');
              onClose();
            }}
          />
          <MenuAction
            icon={<FileText className="w-4 h-4 text-emerald-400" />}
            label="Liquid Notes"
            subtitle="sim://notes"
            onClick={() => {
              onNavigate('sim://notes');
              onClose();
            }}
          />
          <MenuAction
            icon={<Code2 className="w-4 h-4 text-violet-400" />}
            label="Expo Project & Build Config"
            subtitle="sim://repo"
            onClick={() => {
              onNavigate('sim://repo');
              onClose();
            }}
          />

          <div className="my-1.5 border-t border-white/10" />

          <MenuAction
            icon={<Settings className="w-4 h-4 text-zinc-300" />}
            label="Settings"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
          />
        </div>
      </div>
    </div>
  );
}

function MenuAction({
  icon,
  label,
  subtitle,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-3 hover:bg-white/[0.06] transition-colors text-left"
    >
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-zinc-100 whitespace-nowrap truncate">
          {label}
        </span>
        {subtitle && (
          <span className="block text-xs text-zinc-500 font-mono-tabular truncate">
            {subtitle}
          </span>
        )}
      </span>
    </button>
  );
}
