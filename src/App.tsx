import React, {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { CloudOff } from 'lucide-react';
import {
  browserReducer,
  createInitialBrowserState,
  getActiveTab,
} from './core/browserReducer';
import {
  canTabGoBack,
  canTabGoForward,
  createScrollChromeState,
  DEFAULT_HOME_URL,
  formatDisplayHost,
  normalizeUrlInput,
  resolveNearestScreenBg,
  stepScrollChromeState,
} from './core/browserUtils';
import { BrowserSettings, BrowserState } from './core/browserTypes';
import { MobileBrowserBar } from './components/MobileBrowserBar';
import { BrowserMenuModal } from './components/BrowserMenuModal';
import { TabsModal } from './components/TabsModal';
import { SettingsModal } from './components/SettingsModal';
import { LibraryModal } from './components/LibraryModal';
import { BuiltinPages } from './components/BuiltinPages';

const STORAGE_KEY = 'mobile_simulator_web_browser_v1';

function loadInitialState(): BrowserState {
  const base = createInitialBrowserState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<BrowserState>;
    return {
      ...base,
      settings: parsed.settings
        ? { ...base.settings, ...parsed.settings }
        : base.settings,
      bookmarks: Array.isArray(parsed.bookmarks)
        ? parsed.bookmarks
        : base.bookmarks,
      history: Array.isArray(parsed.history) ? parsed.history : base.history,
      notesText:
        typeof parsed.notesText === 'string' ? parsed.notesText : base.notesText,
    };
  } catch {
    return base;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(browserReducer, undefined, loadInitialState);
  const activeTab = useMemo(() => getActiveTab(state), [state]);

  const [menuOpen, setMenuOpen] = useState(false);
  const [tabsOpen, setTabsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [libraryState, setLibraryState] = useState<{
    open: boolean;
    tab: 'bookmarks' | 'history';
  }>({ open: false, tab: 'bookmarks' });

  const [omniboxFocused, setOmniboxFocused] = useState(false);
  const [focusNonce, setFocusNonce] = useState(0);
  const [scrollHidden, setScrollHidden] = useState(false);
  const [dockTheme, setDockTheme] = useState<{ color: string; isLight: boolean }>({
    color: '#07080c',
    isLight: false,
  });

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const scrollChromeRef = useRef(createScrollChromeState());
  const loadTimerRef = useRef<number | null>(null);

  const isBuiltin = activeTab.url.startsWith('sim://');
  const isCurrentBookmarked = useMemo(
    () => state.bookmarks.some((b) => b.url === activeTab.url),
    [state.bookmarks, activeTab.url]
  );

  // Persist settings, bookmarks, history, notes
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          settings: state.settings,
          bookmarks: state.bookmarks,
          history: state.history.slice(0, 60),
          notesText: state.notesText,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [state.settings, state.bookmarks, state.history, state.notesText]);

  const navigateTo = useCallback(
    (rawInput: string) => {
      const normalized = normalizeUrlInput(rawInput, {
        searchEngine: state.settings.searchEngine,
      });
      if (normalized.error) {
        dispatch({
          type: 'SET_TAB_ERROR',
          tabId: activeTab.id,
          errorMessage: normalized.error,
        });
        return;
      }
      if (normalized.isExternalScheme) {
        window.location.href = normalized.url;
        return;
      }
      dispatch({
        type: 'NAVIGATE_TAB',
        tabId: activeTab.id,
        url: normalized.url,
        title: normalized.displayHost,
      });

      if (loadTimerRef.current !== null) {
        window.clearTimeout(loadTimerRef.current);
      }
      if (!normalized.url.startsWith('sim://')) {
        dispatch({
          type: 'SET_TAB_LOADING',
          tabId: activeTab.id,
          isLoading: true,
          progress: 0.45,
        });
        loadTimerRef.current = window.setTimeout(() => {
          dispatch({
            type: 'SET_TAB_LOADING',
            tabId: activeTab.id,
            isLoading: false,
            progress: 0,
          });
        }, 900);
      }
    },
    [activeTab.id, state.settings.searchEngine]
  );

  // Listen for link clicks inside proxied frames
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data as { type?: string; url?: string } | null;
      if (data?.type === 'sim-frame-navigate' && typeof data.url === 'string') {
        navigateTo(data.url);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [navigateTo]);

  // Reset scroll chrome on navigation
  useEffect(() => {
    scrollChromeRef.current = createScrollChromeState();
    setScrollHidden(false);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    if (activeTab.url === 'sim://shop') {
      setDockTheme({ color: '#f5f5f7', isLight: true });
    } else if (isBuiltin) {
      setDockTheme({ color: '#07080c', isLight: false });
    }
  }, [activeTab.id, activeTab.url, isBuiltin]);

  // Handle scroll-to-hide chrome on built-in pages
  const handleBuiltinScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || !state.settings.autoHideToolbar) {
      setScrollHidden(false);
      return;
    }
    const next = stepScrollChromeState(
      scrollChromeRef.current,
      el.scrollTop,
      performance.now(),
      {
        lockVisible:
          omniboxFocused || menuOpen || activeTab.url.startsWith('sim://search'),
      }
    );
    scrollChromeRef.current = next;
    setScrollHidden(next.hidden);
  }, [activeTab.url, menuOpen, omniboxFocused, state.settings.autoHideToolbar]);

  const handleReload = useCallback(() => {
    dispatch({
      type: 'SET_TAB_ERROR',
      tabId: activeTab.id,
      errorMessage: null,
    });
    if (!isBuiltin && iframeRef.current) {
      dispatch({
        type: 'SET_TAB_LOADING',
        tabId: activeTab.id,
        isLoading: true,
        progress: 0.4,
      });
      const target = activeTab.url;
      const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(
        target
      );
      iframeRef.current.src = isLocal
        ? target
        : `/api/frame-proxy?url=${encodeURIComponent(target)}&ua=${state.settings.userAgentMode}`;
    }
  }, [activeTab.id, activeTab.url, isBuiltin, state.settings.userAgentMode]);

  const updateSettings = useCallback((patch: Partial<BrowserSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', patch });
  }, []);

  const toolbarEl = (
    <MobileBrowserBar
      url={activeTab.url}
      isLoading={activeTab.isLoading}
      loadProgress={activeTab.loadProgress}
      canGoBack={canTabGoBack(activeTab)}
      canGoForward={canTabGoForward(activeTab)}
      tabCount={state.tabs.length}
      incognito={activeTab.incognito}
      position={state.settings.toolbarPosition}
      isLightSurface={dockTheme.isLight}
      surfaceBg={dockTheme.color}
      collapsed={state.settings.autoHideToolbar && scrollHidden}
      onSubmitInput={navigateTo}
      onBack={() => dispatch({ type: 'TAB_BACK', tabId: activeTab.id })}
      onForward={() => dispatch({ type: 'TAB_FORWARD', tabId: activeTab.id })}
      onReload={handleReload}
      onOpenTabs={() => setTabsOpen(true)}
      onOpenMenu={() => setMenuOpen(true)}
      onFocusChange={setOmniboxFocused}
      focusNonce={focusNonce}
    />
  );

  const iframeSrc = useMemo(() => {
    if (isBuiltin) return '';
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(
      activeTab.url
    );
    return isLocal
      ? activeTab.url
      : `/api/frame-proxy?url=${encodeURIComponent(activeTab.url)}&ua=${state.settings.userAgentMode}`;
  }, [activeTab.url, isBuiltin, state.settings.userAgentMode]);

  return (
    <div
      className="h-dvh w-full flex flex-col overflow-hidden bg-[#07080c] text-zinc-100"
      data-testid="mobile-browser-shell"
    >
      {state.settings.toolbarPosition === 'top' && toolbarEl}

      <main className="flex-1 min-h-0 relative overflow-hidden">
        {activeTab.errorMessage ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center bg-[#07080c] space-y-3">
            <CloudOff className="w-10 h-10 text-rose-400" />
            <h1 className="text-lg font-display font-bold text-white">
              Unable to open page
            </h1>
            <p className="text-sm text-zinc-400 max-w-sm">
              {activeTab.errorMessage}
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleReload}
                className="min-h-[44px] px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-sm font-semibold text-white transition-colors"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => navigateTo(DEFAULT_HOME_URL)}
                className="min-h-[44px] px-5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-zinc-200 transition-colors"
              >
                Start Page
              </button>
            </div>
          </div>
        ) : isBuiltin ? (
          <div
            ref={scrollContainerRef}
            onScroll={handleBuiltinScroll}
            style={{ zoom: state.settings.zoomPercent / 100 }}
            className="h-full overflow-y-auto ios-scroll-hide"
          >
            <BuiltinPages
              url={activeTab.url}
              incognito={activeTab.incognito}
              bookmarks={state.bookmarks}
              notesText={state.notesText}
              onChangeNotes={(text) => dispatch({ type: 'SET_NOTES_TEXT', text })}
              onNavigate={navigateTo}
              onFocusSearchBar={() => setFocusNonce((n) => n + 1)}
            />
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            key={`${activeTab.id}-${iframeSrc}`}
            src={iframeSrc}
            title={activeTab.title || formatDisplayHost(activeTab.url)}
            style={{ zoom: state.settings.zoomPercent / 100 }}
            className="w-full h-full border-0 bg-white block"
            sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
            onLoad={() => {
              dispatch({
                type: 'SET_TAB_LOADING',
                tabId: activeTab.id,
                isLoading: false,
                progress: 0,
              });
              try {
                const win = iframeRef.current?.contentWindow;
                const doc = win?.document;
                if (win && doc?.body) {
                  const bg = win.getComputedStyle(doc.body).backgroundColor;
                  setDockTheme(resolveNearestScreenBg([bg], '#07080c'));
                  win.addEventListener(
                    'scroll',
                    () => {
                      if (!state.settings.autoHideToolbar) return;
                      const y = win.scrollY || doc.documentElement?.scrollTop || 0;
                      const next = stepScrollChromeState(
                        scrollChromeRef.current,
                        y,
                        performance.now(),
                        { lockVisible: omniboxFocused || menuOpen }
                      );
                      scrollChromeRef.current = next;
                      setScrollHidden(next.hidden);
                    },
                    { passive: true }
                  );
                }
              } catch {
                // Cross-origin frame keeps fallback theme
              }
            }}
          />
        )}
      </main>

      {state.settings.toolbarPosition === 'bottom' && toolbarEl}

      <BrowserMenuModal
        open={menuOpen}
        currentUrl={activeTab.url}
        canGoForward={canTabGoForward(activeTab)}
        isBookmarked={isCurrentBookmarked}
        userAgentMode={state.settings.userAgentMode}
        toolbarPosition={state.settings.toolbarPosition}
        onClose={() => setMenuOpen(false)}
        onForward={() => dispatch({ type: 'TAB_FORWARD', tabId: activeTab.id })}
        onReload={handleReload}
        onToggleBookmark={() =>
          dispatch({
            type: 'TOGGLE_BOOKMARK',
            url: activeTab.url,
            title: activeTab.title || formatDisplayHost(activeTab.url),
          })
        }
        onNewTab={(incognito) => dispatch({ type: 'NEW_TAB', incognito })}
        onOpenBookmarks={() => setLibraryState({ open: true, tab: 'bookmarks' })}
        onOpenHistory={() => setLibraryState({ open: true, tab: 'history' })}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleUserAgent={() =>
          updateSettings({
            userAgentMode:
              state.settings.userAgentMode === 'iphone' ? 'desktop' : 'iphone',
          })
        }
        onToggleToolbarPosition={() =>
          updateSettings({
            toolbarPosition:
              state.settings.toolbarPosition === 'bottom' ? 'top' : 'bottom',
          })
        }
        onNavigate={navigateTo}
      />

      <TabsModal
        open={tabsOpen}
        tabs={state.tabs}
        activeTabId={state.activeTabId}
        onClose={() => setTabsOpen(false)}
        onSelectTab={(tabId) => dispatch({ type: 'SELECT_TAB', tabId })}
        onCloseTab={(tabId) => dispatch({ type: 'CLOSE_TAB', tabId })}
        onNewTab={(incognito) => dispatch({ type: 'NEW_TAB', incognito })}
        onCloseAllTabs={() => dispatch({ type: 'CLOSE_ALL_TABS' })}
      />

      <SettingsModal
        open={settingsOpen}
        settings={state.settings}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onClearHistory={() => dispatch({ type: 'CLEAR_HISTORY' })}
        onResetSettings={() => dispatch({ type: 'RESET_SETTINGS' })}
      />

      <LibraryModal
        open={libraryState.open}
        initialTab={libraryState.tab}
        bookmarks={state.bookmarks}
        history={state.history}
        onClose={() => setLibraryState((s) => ({ ...s, open: false }))}
        onNavigate={navigateTo}
        onRemoveBookmark={(id) => dispatch({ type: 'REMOVE_BOOKMARK', id })}
        onClearHistory={() => dispatch({ type: 'CLEAR_HISTORY' })}
      />
    </div>
  );
}
