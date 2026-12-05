import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking } from 'react-native';
import {
  BrowserAction,
  browserReducer,
  createInitialBrowserState,
  getActiveTab,
} from '../core/browserReducer';
import {
  BrowserSettings,
  BrowserState,
  BrowserTab,
} from '../core/browserTypes';
import {
  DEFAULT_HOME_URL,
  formatDisplayHost,
  normalizeUrlInput,
} from '../core/browserUtils';

const STORAGE_KEY = 'mobile_simulator_browser_state_v1';

interface BrowserContextValue {
  state: BrowserState;
  activeTab: BrowserTab;
  hydrated: boolean;
  dispatch: React.Dispatch<BrowserAction>;
  navigateTo: (rawInput: string, tabId?: string) => { ok: boolean; error?: string };
  openNewTab: (options?: { url?: string; incognito?: boolean }) => void;
  closeTab: (tabId: string) => void;
  selectTab: (tabId: string) => void;
  toggleBookmarkForActive: () => void;
  isCurrentBookmarked: boolean;
  updateSettings: (patch: Partial<BrowserSettings>) => void;
  clearCacheNonce: number;
  triggerClearWebCache: () => void;
}

const BrowserContext = createContext<BrowserContextValue | null>(null);

export function BrowserProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(
    browserReducer,
    undefined,
    () => createInitialBrowserState()
  );
  const [hydrated, setHydrated] = useState(false);
  const [clearCacheNonce, setClearCacheNonce] = useState(0);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as Partial<BrowserState>;
        if (parsed.settings) {
          dispatch({ type: 'UPDATE_SETTINGS', patch: parsed.settings });
        }
        if (typeof parsed.notesText === 'string') {
          dispatch({ type: 'SET_NOTES_TEXT', text: parsed.notesText });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload = {
      settings: state.settings,
      bookmarks: state.bookmarks,
      history: state.history.slice(0, 50),
      notesText: state.notesText,
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch(() => {});
  }, [hydrated, state.settings, state.bookmarks, state.history, state.notesText]);

  const activeTab = useMemo(() => getActiveTab(state), [state]);

  const navigateTo = useCallback(
    (rawInput: string, tabId?: string) => {
      const normalized = normalizeUrlInput(rawInput, {
        searchEngine: state.settings.searchEngine,
      });
      if (normalized.error) {
        dispatch({
          type: 'SET_TAB_ERROR',
          tabId: tabId ?? state.activeTabId,
          errorMessage: normalized.error,
        });
        return { ok: false, error: normalized.error };
      }
      if (normalized.isExternalScheme) {
        Linking.openURL(normalized.url).catch(() => {});
        return { ok: true };
      }
      dispatch({
        type: 'NAVIGATE_TAB',
        tabId: tabId ?? state.activeTabId,
        url: normalized.url,
        title: normalized.displayHost,
      });
      return { ok: true };
    },
    [state.activeTabId, state.settings.searchEngine]
  );

  const openNewTab = useCallback(
    (options?: { url?: string; incognito?: boolean }) => {
      dispatch({
        type: 'NEW_TAB',
        url: options?.url ?? DEFAULT_HOME_URL,
        incognito: options?.incognito,
      });
    },
    []
  );

  const closeTab = useCallback((tabId: string) => {
    dispatch({ type: 'CLOSE_TAB', tabId });
  }, []);

  const selectTab = useCallback((tabId: string) => {
    dispatch({ type: 'SELECT_TAB', tabId });
  }, []);

  const isCurrentBookmarked = useMemo(
    () => state.bookmarks.some((b) => b.url === activeTab.url),
    [state.bookmarks, activeTab.url]
  );

  const toggleBookmarkForActive = useCallback(() => {
    if (!activeTab.url || activeTab.url === DEFAULT_HOME_URL) return;
    dispatch({
      type: 'TOGGLE_BOOKMARK',
      url: activeTab.url,
      title: activeTab.title || formatDisplayHost(activeTab.url),
    });
  }, [activeTab.title, activeTab.url]);

  const updateSettings = useCallback((patch: Partial<BrowserSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', patch });
  }, []);

  const triggerClearWebCache = useCallback(() => {
    setClearCacheNonce((n) => n + 1);
    dispatch({ type: 'CLEAR_HISTORY' });
  }, []);

  const value = useMemo<BrowserContextValue>(
    () => ({
      state,
      activeTab,
      hydrated,
      dispatch,
      navigateTo,
      openNewTab,
      closeTab,
      selectTab,
      toggleBookmarkForActive,
      isCurrentBookmarked,
      updateSettings,
      clearCacheNonce,
      triggerClearWebCache,
    }),
    [
      state,
      activeTab,
      hydrated,
      navigateTo,
      openNewTab,
      closeTab,
      selectTab,
      toggleBookmarkForActive,
      isCurrentBookmarked,
      updateSettings,
      clearCacheNonce,
      triggerClearWebCache,
    ]
  );

  return (
    <BrowserContext.Provider value={value}>{children}</BrowserContext.Provider>
  );
}

export function useBrowser() {
  const ctx = useContext(BrowserContext);
  if (!ctx) {
    throw new Error('useBrowser must be used within BrowserProvider');
  }
  return ctx;
}
