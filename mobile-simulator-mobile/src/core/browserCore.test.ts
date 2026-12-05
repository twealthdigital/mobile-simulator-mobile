import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSearchUrl,
  canTabGoBack,
  canTabGoForward,
  createScrollChromeState,
  formatDisplayHost,
  getUserAgentString,
  IPHONE_SAFARI_USER_AGENT,
  normalizeUrlInput,
  resolveNearestScreenBg,
  stepScrollChromeState,
} from './browserUtils';
import {
  browserReducer,
  createInitialBrowserState,
  getActiveTab,
} from './browserReducer';
import {
  isSafePublicProxyUrl,
  parseBingImageResults,
  parseBingRssResults,
} from './webSearch';

test('normalizeUrlInput handles domains, localhost, searches, external schemes, and unsafe protocols', () => {
  const domain = normalizeUrlInput('apple.com');
  assert.equal(domain.url, 'https://apple.com');
  assert.equal(domain.isSearch, false);
  assert.equal(domain.isBuiltin, false);

  const local = normalizeUrlInput('localhost:3000');
  assert.equal(local.url, 'http://localhost:3000');
  assert.equal(local.isLocalhost, true);

  const liveSearch = normalizeUrlInput('liquid glass safari', { searchEngine: 'live' });
  assert.equal(liveSearch.isSearch, true);
  assert.equal(liveSearch.url, 'sim://search?q=liquid%20glass%20safari');
  assert.equal(liveSearch.isBuiltin, true);

  const ddgSearch = normalizeUrlInput('react native expo', { searchEngine: 'duckduckgo' });
  assert.equal(ddgSearch.isSearch, true);
  assert.equal(ddgSearch.isBuiltin, false);
  assert.equal(ddgSearch.url, 'https://duckduckgo.com/?q=react%20native%20expo');

  const tel = normalizeUrlInput('tel:+15551234567');
  assert.equal(tel.isExternalScheme, true);
  assert.equal(tel.url, 'tel:+15551234567');

  const blocked = normalizeUrlInput('javascript:alert(1)');
  assert.ok(blocked.error);
  assert.equal(blocked.url, '');
});

test('user-agent resolver defaults to iPhone Safari and switches cleanly to desktop', () => {
  assert.equal(getUserAgentString('iphone'), IPHONE_SAFARI_USER_AGENT);
  assert.ok(getUserAgentString('iphone').includes('iPhone'));
  assert.ok(!getUserAgentString('desktop').includes('iPhone'));
});

test('browserReducer manages tabs, navigation history, incognito privacy, bookmarks, and settings', () => {
  let state = createInitialBrowserState(1000);
  assert.equal(state.tabs.length, 1);
  const firstTabId = state.activeTabId;

  // Navigate first tab and verify history recorded
  state = browserReducer(state, {
    type: 'NAVIGATE_TAB',
    url: 'https://apple.com',
    now: 2000,
  });
  assert.equal(getActiveTab(state).url, 'https://apple.com');
  assert.equal(canTabGoBack(getActiveTab(state)), true);
  assert.equal(state.history.length, 1);

  // Back & Forward
  state = browserReducer(state, { type: 'TAB_BACK', now: 2100 });
  assert.equal(getActiveTab(state).url, 'sim://home');
  assert.equal(canTabGoForward(getActiveTab(state)), true);
  state = browserReducer(state, { type: 'TAB_FORWARD', now: 2200 });
  assert.equal(getActiveTab(state).url, 'https://apple.com');

  // New Incognito tab does not append to history
  state = browserReducer(state, {
    type: 'NEW_TAB',
    id: 'tab-incognito',
    incognito: true,
    now: 3000,
  });
  assert.equal(state.tabs.length, 2);
  assert.equal(state.activeTabId, 'tab-incognito');
  state = browserReducer(state, {
    type: 'NAVIGATE_TAB',
    url: 'https://example.org',
    now: 3100,
  });
  assert.equal(state.history.length, 1);

  // Bookmark toggle
  state = browserReducer(state, {
    type: 'TOGGLE_BOOKMARK',
    url: 'https://example.org',
    title: 'Example',
    now: 3200,
  });
  assert.ok(state.bookmarks.some((b) => b.url === 'https://example.org'));
  state = browserReducer(state, {
    type: 'TOGGLE_BOOKMARK',
    url: 'https://example.org',
    title: 'Example',
    now: 3300,
  });
  assert.ok(!state.bookmarks.some((b) => b.url === 'https://example.org'));

  // Closing last tab creates a clean home tab
  state = browserReducer(state, { type: 'CLOSE_TAB', tabId: 'tab-incognito', now: 3400 });
  assert.equal(state.tabs.length, 1);
  assert.equal(state.activeTabId, firstTabId);
  state = browserReducer(state, { type: 'CLOSE_TAB', tabId: firstTabId, now: 3500 });
  assert.equal(state.tabs.length, 1);
  assert.equal(getActiveTab(state).url, 'sim://home');

  // Chrome-style settings updates
  state = browserReducer(state, {
    type: 'UPDATE_SETTINGS',
    patch: { toolbarPosition: 'top', userAgentMode: 'desktop', zoomPercent: 115 },
  });
  assert.equal(state.settings.toolbarPosition, 'top');
  assert.equal(state.settings.userAgentMode, 'desktop');
  assert.equal(state.settings.zoomPercent, 115);
});

test('adaptive dock luminance and scroll chrome state behave deterministically', () => {
  const light = resolveNearestScreenBg(['transparent', 'rgb(245, 245, 247)']);
  assert.equal(light.isLight, true);

  const dark = resolveNearestScreenBg(['rgba(0, 0, 0, 0)', '#090a0e']);
  assert.equal(dark.isLight, false);

  let chrome = createScrollChromeState();
  chrome = stepScrollChromeState(chrome, 30, 100);
  assert.equal(chrome.hidden, true);
  chrome = stepScrollChromeState(chrome, 10, 500);
  assert.equal(chrome.hidden, false);
});

test('webSearch parsers extract RSS results, filter Wikipedia by default, and validate public URLs', () => {
  const sampleXml = `
    <rss><channel>
      <item><title>Apple</title><link>https://www.apple.com/</link><description>Official Apple</description></item>
      <item><title>Wikipedia</title><link>https://en.wikipedia.org/wiki/Apple</link><description>Wiki</description></item>
    </channel></rss>
  `;
  const results = parseBingRssResults(sampleXml);
  assert.equal(results.length, 1);
  assert.equal(results[0].domain, 'apple.com');

  const withWiki = parseBingRssResults(sampleXml, { allowWikipedia: true });
  assert.equal(withWiki.length, 2);

  const sampleImgHtml = `<a m="{&quot;turl&quot;:&quot;https://tse1.mm.bing.net/th?id=1&quot;,&quot;murl&quot;:&quot;https://example.com/hero.jpg&quot;,&quot;purl&quot;:&quot;https://example.com/post&quot;,&quot;t&quot;:&quot;Titanium&quot;}"></a>`;
  const imgs = parseBingImageResults(sampleImgHtml);
  assert.equal(imgs.length, 1);
  assert.equal(imgs[0].domain, 'example.com');

  assert.equal(isSafePublicProxyUrl('https://apple.com'), true);
  assert.equal(isSafePublicProxyUrl('http://127.0.0.1:8080'), false);
  assert.equal(isSafePublicProxyUrl('http://192.168.1.1'), false);
  assert.equal(formatDisplayHost(buildSearchUrl('expo', 'google')), 'expo');
});
