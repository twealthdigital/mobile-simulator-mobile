export type SearchEngineId = 'live' | 'duckduckgo' | 'google' | 'bing';

export type ToolbarPosition = 'bottom' | 'top';

export type UserAgentMode = 'iphone' | 'desktop';

export type ZoomPercent = 85 | 100 | 115 | 125;

export interface BrowserSettings {
  toolbarPosition: ToolbarPosition;
  autoHideToolbar: boolean;
  userAgentMode: UserAgentMode;
  searchEngine: SearchEngineId;
  zoomPercent: ZoomPercent;
  edgeBlurSafeArea: boolean;
  blockPopups: boolean;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
  webCanGoBack: boolean;
  webCanGoForward: boolean;
  incognito: boolean;
  isLoading: boolean;
  loadProgress: number;
  errorMessage: string | null;
  lastUpdatedAt: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  createdAt: number;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface BrowserState {
  tabs: BrowserTab[];
  activeTabId: string;
  bookmarks: BookmarkItem[];
  history: HistoryItem[];
  settings: BrowserSettings;
  notesText: string;
}

export interface NormalizedNavigation {
  url: string;
  displayHost: string;
  isSearch: boolean;
  isLocalhost: boolean;
  isBuiltin: boolean;
  isExternalScheme: boolean;
  error?: string;
}

export interface WebSearchResultItem {
  title: string;
  snippet: string;
  url: string;
  domain: string;
  faviconUrl: string;
  thumbnail?: string;
}

export interface WebSearchImageItem {
  title: string;
  thumbUrl: string;
  fullUrl: string;
  pageUrl: string;
  domain: string;
}

export interface WebSearchResponse {
  query: string;
  results: WebSearchResultItem[];
  images: WebSearchImageItem[];
  fetchedAt: number;
}
