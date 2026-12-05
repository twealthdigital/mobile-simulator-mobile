import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Globe,
  Lock,
  MoreVertical,
  RotateCw,
  X,
} from 'lucide-react';
import { DEFAULT_HOME_URL, formatDisplayHost } from '../core/browserUtils';

interface MobileBrowserBarProps {
  url: string;
  isLoading: boolean;
  loadProgress: number;
  canGoBack: boolean;
  canGoForward: boolean;
  tabCount: number;
  incognito: boolean;
  position: 'bottom' | 'top';
  isLightSurface: boolean;
  surfaceBg: string;
  collapsed: boolean;
  onSubmitInput: (value: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onOpenTabs: () => void;
  onOpenMenu: () => void;
  onFocusChange?: (focused: boolean) => void;
  focusNonce?: number;
}

export function MobileBrowserBar({
  url,
  isLoading,
  loadProgress,
  canGoBack,
  canGoForward,
  tabCount,
  incognito,
  position,
  isLightSurface,
  surfaceBg,
  collapsed,
  onSubmitInput,
  onBack,
  onForward,
  onReload,
  onOpenTabs,
  onOpenMenu,
  onFocusChange,
  focusNonce = 0,
}: MobileBrowserBarProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const isHome = url === DEFAULT_HOME_URL;

  useEffect(() => {
    if (!focused) {
      setDraft(isHome ? '' : formatDisplayHost(url));
    }
  }, [url, isHome, focused]);

  useEffect(() => {
    if (focusNonce > 0) {
      inputRef.current?.focus();
    }
  }, [focusNonce]);

  const isLight = isLightSurface && !incognito;
  const isHttps = url.startsWith('https://') || url.startsWith('sim://');
  const isCollapsed = collapsed && !focused;

  return (
    <header
      data-testid="browser-toolbar"
      data-position={position}
      data-light={isLight ? 'true' : 'false'}
      data-collapsed={isCollapsed ? 'true' : 'false'}
      style={{
        backgroundColor: incognito ? '#110f1b' : surfaceBg,
        maxHeight: isCollapsed ? 0 : 88,
        opacity: isCollapsed ? 0 : 1,
      }}
      className={`relative z-30 w-full shrink-0 overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isCollapsed ? 'pointer-events-none border-0 py-0' : 'py-2 px-2.5 sm:px-4'
      } ${
        position === 'bottom'
          ? isLight
            ? 'border-t border-black/10'
            : 'border-t border-white/[0.08]'
          : isLight
            ? 'border-b border-black/10'
            : 'border-b border-white/[0.08]'
      }`}
    >
      {isLoading && (
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-[2px] bg-white/10"
        >
          <div
            className={`h-full transition-all duration-150 ${
              incognito ? 'bg-violet-400' : 'bg-sky-400'
            }`}
            style={{ width: `${Math.max(12, Math.min(100, Math.round(loadProgress * 100)))}%` }}
          />
        </div>
      )}

      <div className="mx-auto max-w-5xl flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          onClick={onBack}
          disabled={!canGoBack}
          aria-label="Navigate Back"
          className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors disabled:opacity-30 disabled:pointer-events-none shrink-0 ${
            isLight
              ? 'text-zinc-900 hover:bg-black/5'
              : 'text-zinc-100 hover:bg-white/10'
          }`}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {canGoForward && !focused && (
          <button
            type="button"
            onClick={onForward}
            aria-label="Navigate Forward"
            className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors shrink-0 ${
              isLight
                ? 'text-zinc-900 hover:bg-black/5'
                : 'text-zinc-100 hover:bg-white/10'
            }`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cleaned = draft.trim();
            if (!cleaned) return;
            onSubmitInput(cleaned);
            inputRef.current?.blur();
          }}
          className={`relative flex-1 min-w-0 flex items-center h-11 rounded-full px-3.5 transition-all ${
            isLight ? 'liquid-glass-pill-light' : 'liquid-glass-pill'
          } ${
            focused
              ? incognito
                ? 'ring-2 ring-violet-400/70'
                : 'ring-2 ring-sky-400/70'
              : ''
          }`}
        >
          <label htmlFor="mobile-browser-omnibox" className="sr-only">
            Browser address and search bar
          </label>
          <span className="mr-2 flex items-center pointer-events-none shrink-0">
            {incognito ? (
              <EyeOff className="w-4 h-4 text-violet-400" />
            ) : isHttps ? (
              <Lock
                className={`w-3.5 h-3.5 ${
                  isLight ? 'text-emerald-600' : 'text-emerald-400'
                }`}
              />
            ) : (
              <Globe
                className={`w-3.5 h-3.5 ${
                  isLight ? 'text-sky-600' : 'text-sky-400'
                }`}
              />
            )}
          </span>

          <input
            ref={inputRef}
            id="mobile-browser-omnibox"
            type="text"
            value={draft}
            onFocus={(e) => {
              const el = e.currentTarget;
              setFocused(true);
              onFocusChange?.(true);
              const nextVal = isHome
                ? ''
                : url.startsWith('sim://search')
                  ? formatDisplayHost(url)
                  : url;
              setDraft(nextVal);
              window.requestAnimationFrame(() => {
                el.select();
              });
            }}
            onBlur={() => {
              setFocused(false);
              onFocusChange?.(false);
              setDraft(isHome ? '' : formatDisplayHost(url));
            }}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Search or enter URL"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            className={`flex-1 min-w-0 bg-transparent text-[13px] sm:text-sm font-medium focus:outline-none ${
              focused ? 'text-left' : 'text-center'
            } ${
              isLight
                ? 'text-zinc-950 placeholder:text-zinc-500'
                : 'text-white placeholder:text-zinc-400'
            }`}
          />

          {focused && draft ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setDraft('')}
              aria-label="Clear address bar"
              className={`ml-1 p-1.5 rounded-full transition-colors ${
                isLight
                  ? 'text-zinc-500 hover:text-zinc-900'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onReload}
              aria-label="Reload page"
              className={`ml-1 p-1.5 rounded-full transition-colors ${
                isLight
                  ? 'text-zinc-700 hover:text-zinc-950'
                  : 'text-zinc-200 hover:text-white'
              }`}
            >
              <RotateCw
                className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-400' : ''}`}
              />
            </button>
          )}
        </form>

        {!focused && (
          <button
            type="button"
            onClick={onOpenTabs}
            aria-label={`Open tabs switcher (${tabCount} ${tabCount === 1 ? 'tab' : 'tabs'})`}
            data-testid="tabs-switcher-button"
            className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors shrink-0 ${
              isLight
                ? 'text-zinc-900 hover:bg-black/5'
                : 'text-zinc-100 hover:bg-white/10'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-md border-[1.75px] text-[11px] font-bold font-mono-tabular flex items-center justify-center ${
                isLight ? 'border-zinc-900' : 'border-zinc-100'
              }`}
            >
              {tabCount > 99 ? '99' : tabCount}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Browser menu and settings"
          data-testid="browser-menu-button"
          className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors shrink-0 ${
            isLight
              ? 'text-zinc-900 hover:bg-black/5'
              : 'text-zinc-100 hover:bg-white/10'
          }`}
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
