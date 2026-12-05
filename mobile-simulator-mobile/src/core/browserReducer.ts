import {
  BookmarkItem,
  BrowserSettings,
  BrowserState,
  BrowserTab,
} from './browserTypes';
import { DEFAULT_HOME_URL, formatDisplayHost } from './browserUtils';

export const DEFAULT_BROWSER_SETTINGS: BrowserSettings = {
  toolbarPosition: 'bottom',
  autoHideToolbar: true,
  userAgentMode: 'iphone',
  searchEngine: 'live',
  zoomPercent: 100,
  edgeBlurSafeArea: true,
  blockPopups: true,
};

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-lab',
    title: 'Touch & Input Lab',
    url: 'sim://lab',
    createdAt: 1700000001000,
  },
  {
    id: 'bm-shop',
    title: 'Titanium Studio',
    url: 'sim://shop',
    createdAt: 1700000002000,
  },
  {
    id: 'bm-notes',
    title: 'Liquid Notes',
    url: 'sim://notes',
    createdAt: 1700000003000,
  },
  {
    id: 'bm-apple',
    title: 'Apple',
    url: 'https://www.apple.com',
    createdAt: 1700000004000,
  },
];

export function createBrowserTab(options?: {
  id?: string;
  url?: string;
  incognito?: boolean;
  now?: number;
}): BrowserTab {
  const now = options?.now ?? Date.now();
  const url = options?.url ?? DEFAULT_HOME_URL;
  return {
    id: options?.id ?? `tab-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: formatDisplayHost(url),
    url,
    history: [url],
    historyIndex: 0,
    webCanGoBack: false,
    webCanGoForward: false,
    incognito: Boolean(options?.incognito),
    isLoading: false,
    loadProgress: 0,
    errorMessage: null,
    lastUpdatedAt: now,
  };
}

export function createInitialBrowserState(now = Date.now()): BrowserState {
  const initialTab = createBrowserTab({ id: 'tab-initial', url: DEFAULT_HOME_URL, now });
  return {
    tabs: [initialTab],
    activeTabId: initialTab.id,
    bookmarks: DEFAULT_BOOKMARKS,
    history: [],
    settings: DEFAULT_BROWSER_SETTINGS,
    notesText:
      'Mobile Browser Notes\n\n• Native device keyboard active\n• Swipe and pinch gestures enabled\n• Adaptive iPhone Liquid Glass chrome',
  };
}

export type BrowserAction =
  | { type: 'NEW_TAB'; url?: string; incognito?: boolean; id?: string; now?: number }
  | { type: 'SELECT_TAB'; tabId: string }
  | { type: 'CLOSE_TAB'; tabId: string; now?: number }
  | { type: 'CLOSE_ALL_TABS'; now?: number }
  | { type: 'NAVIGATE_TAB'; tabId?: string; url: string; title?: string; now?: number }
  | { type: 'TAB_BACK'; tabId?: string; now?: number }
  | { type: 'TAB_FORWARD'; tabId?: string; now?: number }
  | {
      type: 'SYNC_WEBVIEW_NAV';
      tabId: string;
      url: string;
      title?: string;
      canGoBack?: boolean;
      canGoForward?: boolean;
      now?: number;
    }
  | { type: 'SET_TAB_LOADING'; tabId: string; isLoading: boolean; progress?: number }
  | { type: 'SET_TAB_ERROR'; tabId: string; errorMessage: string | null }
  | { type: 'TOGGLE_BOOKMARK'; url: string; title: string; now?: number }
  | { type: 'REMOVE_BOOKMARK'; id: string }
  | { type: 'CLEAR_HISTORY' }
  | { type: 'CLEAR_ALL_DATA'; now?: number }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<BrowserSettings> }
  | { type: 'RESET_SETTINGS' }
  | { type: 'SET_NOTES_TEXT'; text: string };

export function browserReducer(state: BrowserState, action: BrowserAction): BrowserState {
  switch (action.type) {
    case 'NEW_TAB': {
      const tab = createBrowserTab({
        id: action.id,
        url: action.url ?? DEFAULT_HOME_URL,
        incognito: action.incognito,
        now: action.now,
      });
      return {
        ...state,
        tabs: [...state.tabs, tab],
        activeTabId: tab.id,
      };
    }

    case 'SELECT_TAB': {
      if (!state.tabs.some((t) => t.id === action.tabId)) return state;
      return {
        ...state,
        activeTabId: action.tabId,
      };
    }

    case 'CLOSE_TAB': {
      const idx = state.tabs.findIndex((t) => t.id === action.tabId);
      if (idx === -1) return state;
      if (state.tabs.length === 1) {
        const replacement = createBrowserTab({
          url: DEFAULT_HOME_URL,
          now: action.now,
        });
        return {
          ...state,
          tabs: [replacement],
          activeTabId: replacement.id,
        };
      }
      const nextTabs = state.tabs.filter((t) => t.id !== action.tabId);
      let nextActiveId = state.activeTabId;
      if (state.activeTabId === action.tabId) {
        const fallbackIdx = Math.min(idx, nextTabs.length - 1);
        nextActiveId = nextTabs[fallbackIdx].id;
      }
      return {
        ...state,
        tabs: nextTabs,
        activeTabId: nextActiveId,
      };
    }

    case 'CLOSE_ALL_TABS': {
      const fresh = createBrowserTab({ url: DEFAULT_HOME_URL, now: action.now });
      return {
        ...state,
        tabs: [fresh],
        activeTabId: fresh.id,
      };
    }

    case 'NAVIGATE_TAB': {
      const targetTabId = action.tabId ?? state.activeTabId;
      const now = action.now ?? Date.now();
      const targetTab = state.tabs.find((t) => t.id === targetTabId);
      if (!targetTab) return state;

      const nextTitle = action.title?.trim() || formatDisplayHost(action.url);
      const nextTabs = state.tabs.map((tab) => {
        if (tab.id !== targetTabId) return tab;
        const currentEntry = tab.history[tab.historyIndex];
        const truncated = tab.history.slice(0, tab.historyIndex + 1);
        const nextHistory =
          currentEntry === action.url ? truncated : [...truncated, action.url];
        return {
          ...tab,
          url: action.url,
          title: nextTitle,
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
          errorMessage: null,
          isLoading: !action.url.startsWith('sim://'),
          loadProgress: action.url.startsWith('sim://') ? 0 : 0.25,
          lastUpdatedAt: now,
        };
      });

      const shouldRecordHistory =
        !targetTab.incognito && action.url !== DEFAULT_HOME_URL;
      const nextHistoryLog = shouldRecordHistory
        ? [
            {
              id: `hist-${now}-${Math.random().toString(36).slice(2, 6)}`,
              title: nextTitle,
              url: action.url,
              visitedAt: now,
            },
            ...state.history.filter((h) => h.url !== action.url),
          ].slice(0, 80)
        : state.history;

      return {
        ...state,
        tabs: nextTabs,
        history: nextHistoryLog,
      };
    }

    case 'TAB_BACK': {
      const targetTabId = action.tabId ?? state.activeTabId;
      const now = action.now ?? Date.now();
      return {
        ...state,
        tabs: state.tabs.map((tab) => {
          if (tab.id !== targetTabId || tab.historyIndex <= 0) return tab;
          const nextIndex = tab.historyIndex - 1;
          const nextUrl = tab.history[nextIndex];
          return {
            ...tab,
            url: nextUrl,
            title: formatDisplayHost(nextUrl),
            historyIndex: nextIndex,
            errorMessage: null,
            lastUpdatedAt: now,
          };
        }),
      };
    }

    case 'TAB_FORWARD': {
      const targetTabId = action.tabId ?? state.activeTabId;
      const now = action.now ?? Date.now();
      return {
        ...state,
        tabs: state.tabs.map((tab) => {
          if (tab.id !== targetTabId || tab.historyIndex >= tab.history.length - 1) {
            return tab;
          }
          const nextIndex = tab.historyIndex + 1;
          const nextUrl = tab.history[nextIndex];
          return {
            ...tab,
            url: nextUrl,
            title: formatDisplayHost(nextUrl),
            historyIndex: nextIndex,
            errorMessage: null,
            lastUpdatedAt: now,
          };
        }),
      };
    }

    case 'SYNC_WEBVIEW_NAV': {
      const now = action.now ?? Date.now();
      return {
        ...state,
        tabs: state.tabs.map((tab) => {
          if (tab.id !== action.tabId) return tab;
          const nextTitle = action.title?.trim() || formatDisplayHost(action.url);
          const currentEntry = tab.history[tab.historyIndex];
          const nextHistory =
            currentEntry === action.url || action.url === DEFAULT_HOME_URL
              ? tab.history
              : [...tab.history.slice(0, tab.historyIndex + 1), action.url];
          return {
            ...tab,
            url: action.url,
            title: nextTitle,
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
            webCanGoBack: action.canGoBack ?? tab.webCanGoBack,
            webCanGoForward: action.canGoForward ?? tab.webCanGoForward,
            lastUpdatedAt: now,
          };
        }),
      };
    }

    case 'SET_TAB_LOADING': {
      return {
        ...state,
        tabs: state.tabs.map((tab) =>
          tab.id === action.tabId
            ? {
                ...tab,
                isLoading: action.isLoading,
                loadProgress:
                  action.progress !== undefined
                    ? action.progress
                    : action.isLoading
                      ? 0.35
                      : 0,
              }
            : tab
        ),
      };
    }

    case 'SET_TAB_ERROR': {
      return {
        ...state,
        tabs: state.tabs.map((tab) =>
          tab.id === action.tabId
            ? {
                ...tab,
                errorMessage: action.errorMessage,
                isLoading: false,
                loadProgress: 0,
              }
            : tab
        ),
      };
    }

    case 'TOGGLE_BOOKMARK': {
      const exists = state.bookmarks.some((b) => b.url === action.url);
      if (exists) {
        return {
          ...state,
          bookmarks: state.bookmarks.filter((b) => b.url !== action.url),
        };
      }
      const now = action.now ?? Date.now();
      return {
        ...state,
        bookmarks: [
          {
            id: `bm-${now}`,
            title: action.title.trim() || formatDisplayHost(action.url),
            url: action.url,
            createdAt: now,
          },
          ...state.bookmarks,
        ],
      };
    }

    case 'REMOVE_BOOKMARK': {
      return {
        ...state,
        bookmarks: state.bookmarks.filter((b) => b.id !== action.id),
      };
    }

    case 'CLEAR_HISTORY': {
      return {
        ...state,
        history: [],
      };
    }

    case 'CLEAR_ALL_DATA': {
      const fresh = createBrowserTab({ url: DEFAULT_HOME_URL, now: action.now });
      return {
        ...state,
        tabs: [fresh],
        activeTabId: fresh.id,
        history: [],
      };
    }

    case 'UPDATE_SETTINGS': {
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.patch,
        },
      };
    }

    case 'RESET_SETTINGS': {
      return {
        ...state,
        settings: DEFAULT_BROWSER_SETTINGS,
      };
    }

    case 'SET_NOTES_TEXT': {
      return {
        ...state,
        notesText: action.text,
      };
    }

    default:
      return state;
  }
}

export function getActiveTab(state: BrowserState): BrowserTab {
  return state.tabs.find((t) => t.id === state.activeTabId) ?? state.tabs[0];
}
