import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebView, { WebViewNavigation } from 'react-native-webview';
import type { WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useBrowser } from '../src/context/BrowserContext';
import {
  canTabGoBack,
  canTabGoForward,
  createScrollChromeState,
  DEFAULT_HOME_URL,
  getUserAgentString,
  resolveNearestScreenBg,
  stepScrollChromeState,
} from '../src/core/browserUtils';
import { BrowserToolbar } from '../src/components/BrowserToolbar';
import { BrowserMenuSheet } from '../src/components/BrowserMenuSheet';
import { BuiltinMobilePages } from '../src/components/BuiltinMobilePages';

export default function BrowserScreen() {
  const router = useRouter();
  const {
    state,
    activeTab,
    dispatch,
    navigateTo,
    openNewTab,
    toggleBookmarkForActive,
    isCurrentBookmarked,
    updateSettings,
    clearCacheNonce,
  } = useBrowser();

  const webViewRef = useRef<WebView>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [omniboxFocused, setOmniboxFocused] = useState(false);
  const [isLightSurface, setIsLightSurface] = useState(false);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);
  const scrollStateRef = useRef(createScrollChromeState());

  const isBuiltin = activeTab.url.startsWith('sim://');
  const userAgent = getUserAgentString(state.settings.userAgentMode);

  useEffect(() => {
    scrollStateRef.current = createScrollChromeState();
    setToolbarCollapsed(false);
    if (!isBuiltin) {
      setIsLightSurface(false);
    }
  }, [activeTab.id, activeTab.url, isBuiltin]);

  // Android hardware back button navigates within WebView / tab history first
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      if (!isBuiltin && activeTab.webCanGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      if (activeTab.historyIndex > 0) {
        dispatch({ type: 'TAB_BACK', tabId: activeTab.id });
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeTab.historyIndex, activeTab.id, activeTab.webCanGoBack, dispatch, isBuiltin, menuOpen]);

  const handleBack = useCallback(() => {
    if (!isBuiltin && activeTab.webCanGoBack && webViewRef.current) {
      webViewRef.current.goBack();
      return;
    }
    if (activeTab.historyIndex > 0) {
      dispatch({ type: 'TAB_BACK', tabId: activeTab.id });
    }
  }, [activeTab.historyIndex, activeTab.id, activeTab.webCanGoBack, dispatch, isBuiltin]);

  const handleForward = useCallback(() => {
    if (!isBuiltin && activeTab.webCanGoForward && webViewRef.current) {
      webViewRef.current.goForward();
      return;
    }
    if (activeTab.historyIndex < activeTab.history.length - 1) {
      dispatch({ type: 'TAB_FORWARD', tabId: activeTab.id });
    }
  }, [
    activeTab.history.length,
    activeTab.historyIndex,
    activeTab.id,
    activeTab.webCanGoForward,
    dispatch,
    isBuiltin,
  ]);

  const handleReload = useCallback(() => {
    if (!isBuiltin && webViewRef.current) {
      dispatch({ type: 'SET_TAB_ERROR', tabId: activeTab.id, errorMessage: null });
      webViewRef.current.reload();
    }
  }, [activeTab.id, dispatch, isBuiltin]);

  const handleStopLoading = useCallback(() => {
    if (!isBuiltin && webViewRef.current) {
      webViewRef.current.stopLoading();
      dispatch({ type: 'SET_TAB_LOADING', tabId: activeTab.id, isLoading: false, progress: 0 });
    }
  }, [activeTab.id, dispatch, isBuiltin]);

  const handleScrollY = useCallback(
    (y: number) => {
      if (!state.settings.autoHideToolbar) {
        setToolbarCollapsed(false);
        return;
      }
      const next = stepScrollChromeState(scrollStateRef.current, y, Date.now(), {
        lockVisible:
          omniboxFocused || menuOpen || activeTab.url.startsWith('sim://search'),
      });
      scrollStateRef.current = next;
      setToolbarCollapsed(next.hidden);
    },
    [activeTab.url, menuOpen, omniboxFocused, state.settings.autoHideToolbar]
  );

  const injectedBridgeJs = `
    (function() {
      if (window.__mobileSimBridgeAttached) return;
      window.__mobileSimBridgeAttached = true;
      var zoom = ${state.settings.zoomPercent};
      if (zoom !== 100 && document.documentElement) {
        document.documentElement.style.zoom = (zoom / 100).toString();
      }
      function sampleBottomBg() {
        try {
          var cx = Math.max(1, Math.floor(window.innerWidth / 2));
          var cy = Math.max(1, window.innerHeight - 6);
          var colors = [];
          var el = document.elementFromPoint(cx, cy);
          var depth = 0;
          while (el && depth < 12) {
            colors.push(window.getComputedStyle(el).backgroundColor);
            el = el.parentElement;
            depth++;
          }
          if (document.body) colors.push(window.getComputedStyle(document.body).backgroundColor);
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'bg', colors: colors }));
        } catch (e) {}
      }
      window.addEventListener('load', sampleBottomBg);
      setTimeout(sampleBottomBg, 400);
      var lastSent = 0;
      window.addEventListener('scroll', function() {
        var now = Date.now();
        if (now - lastSent < 80) return;
        lastSent = now;
        var y = window.scrollY || document.documentElement.scrollTop || 0;
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'scroll', y: y }));
        sampleBottomBg();
      }, { passive: true });
    })();
    true;
  `;

  const handleWebMessage = (event: WebViewMessageEvent) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        y?: number;
        colors?: string[];
      };
      if (payload.type === 'scroll' && typeof payload.y === 'number') {
        handleScrollY(payload.y);
      } else if (payload.type === 'bg' && Array.isArray(payload.colors)) {
        const resolved = resolveNearestScreenBg(payload.colors);
        setIsLightSurface(resolved.isLight);
      }
    } catch {
      // Ignore malformed messages
    }
  };

  const handleNavStateChange = (navState: WebViewNavigation) => {
    if (!navState.url || navState.url === 'about:blank') return;
    dispatch({
      type: 'SYNC_WEBVIEW_NAV',
      tabId: activeTab.id,
      url: navState.url,
      title: navState.title || activeTab.title,
      canGoBack: navState.canGoBack,
      canGoForward: navState.canGoForward,
    });
  };

  const toolbar = (
    <BrowserToolbar
      url={activeTab.url}
      isLoading={activeTab.isLoading}
      loadProgress={activeTab.loadProgress}
      canGoBack={canTabGoBack(activeTab)}
      canGoForward={canTabGoForward(activeTab)}
      tabCount={state.tabs.length}
      incognito={activeTab.incognito}
      position={state.settings.toolbarPosition}
      isLightSurface={isLightSurface}
      collapsed={toolbarCollapsed}
      onSubmitInput={(val) => navigateTo(val)}
      onBack={handleBack}
      onForward={handleForward}
      onReload={handleReload}
      onStopLoading={handleStopLoading}
      onOpenTabs={() => router.push('/tabs')}
      onOpenMenu={() => setMenuOpen(true)}
      onFocusChange={setOmniboxFocused}
    />
  );

  return (
    <SafeAreaView
      edges={
        state.settings.toolbarPosition === 'top'
          ? ['top', 'bottom', 'left', 'right']
          : ['top', 'bottom', 'left', 'right']
      }
      style={[
        styles.root,
        { backgroundColor: isLightSurface && !activeTab.incognito ? '#f5f5f7' : '#07080c' },
      ]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {state.settings.toolbarPosition === 'top' && toolbar}

        <View style={styles.viewport}>
          {activeTab.errorMessage ? (
            <View style={styles.errorContainer}>
              <Ionicons name="cloud-offline-outline" size={40} color="#fb7185" />
              <Text style={styles.errorHeading}>Unable to open page</Text>
              <Text style={styles.errorBody}>{activeTab.errorMessage}</Text>
              <View style={styles.errorActions}>
                <Pressable onPress={handleReload} style={styles.retryBtn}>
                  <Text style={styles.retryBtnText}>Retry</Text>
                </Pressable>
                <Pressable
                  onPress={() => navigateTo(DEFAULT_HOME_URL)}
                  style={styles.homeBtn}
                >
                  <Text style={styles.homeBtnText}>Start Page</Text>
                </Pressable>
              </View>
            </View>
          ) : isBuiltin ? (
            <BuiltinMobilePages
              url={activeTab.url}
              incognito={activeTab.incognito}
              bookmarks={state.bookmarks}
              notesText={state.notesText}
              onChangeNotes={(text) => dispatch({ type: 'SET_NOTES_TEXT', text })}
              onNavigate={(target) => navigateTo(target)}
              onScrollY={handleScrollY}
              onSurfaceTheme={setIsLightSurface}
            />
          ) : (
            <WebView
              key={`${activeTab.id}-${state.settings.userAgentMode}-${clearCacheNonce}`}
              ref={webViewRef}
              source={{ uri: activeTab.url }}
              userAgent={userAgent}
              style={styles.flex}
              allowsBackForwardNavigationGestures
              pullToRefreshEnabled
              scalesPageToFit
              setBuiltInZoomControls
              setDisplayZoomControls={false}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled
              domStorageEnabled
              incognito={activeTab.incognito}
              injectedJavaScript={injectedBridgeJs}
              onMessage={handleWebMessage}
              onNavigationStateChange={handleNavStateChange}
              onLoadStart={() =>
                dispatch({
                  type: 'SET_TAB_LOADING',
                  tabId: activeTab.id,
                  isLoading: true,
                  progress: 0.2,
                })
              }
              onLoadProgress={({ nativeEvent }) =>
                dispatch({
                  type: 'SET_TAB_LOADING',
                  tabId: activeTab.id,
                  isLoading: nativeEvent.progress < 0.99,
                  progress: nativeEvent.progress,
                })
              }
              onLoadEnd={() =>
                dispatch({
                  type: 'SET_TAB_LOADING',
                  tabId: activeTab.id,
                  isLoading: false,
                  progress: 0,
                })
              }
              onError={({ nativeEvent }) =>
                dispatch({
                  type: 'SET_TAB_ERROR',
                  tabId: activeTab.id,
                  errorMessage:
                    nativeEvent.description || `Could not load ${activeTab.url}`,
                })
              }
              onHttpError={({ nativeEvent }) => {
                if (nativeEvent.statusCode >= 500) {
                  dispatch({
                    type: 'SET_TAB_ERROR',
                    tabId: activeTab.id,
                    errorMessage: `Server returned HTTP ${nativeEvent.statusCode}.`,
                  });
                }
              }}
              onShouldStartLoadWithRequest={(req) => {
                const target = req.url || '';
                if (/^(tel|mailto|sms|geo):/i.test(target)) {
                  Linking.openURL(target).catch(() => {});
                  return false;
                }
                if (/^(javascript|data|vbscript|file):/i.test(target)) {
                  return false;
                }
                return true;
              }}
            />
          )}
        </View>

        {state.settings.toolbarPosition === 'bottom' && toolbar}
      </KeyboardAvoidingView>

      <BrowserMenuSheet
        visible={menuOpen}
        currentUrl={activeTab.url}
        currentTitle={activeTab.title}
        canGoForward={canTabGoForward(activeTab)}
        isBookmarked={isCurrentBookmarked}
        userAgentMode={state.settings.userAgentMode}
        toolbarPosition={state.settings.toolbarPosition}
        onClose={() => setMenuOpen(false)}
        onForward={handleForward}
        onReload={handleReload}
        onToggleBookmark={toggleBookmarkForActive}
        onNewTab={(incognito) => openNewTab({ incognito })}
        onOpenBookmarks={() => router.push('/library?tab=bookmarks')}
        onOpenHistory={() => router.push('/library?tab=history')}
        onOpenSettings={() => router.push('/settings')}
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
        onNavigateBuiltin={(builtinUrl) => navigateTo(builtinUrl)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  viewport: {
    flex: 1,
    overflow: 'hidden',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#07080c',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  errorHeading: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  errorBody: {
    color: '#a1a1aa',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  retryBtn: {
    backgroundColor: '#0ea5e9',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  homeBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  homeBtnText: {
    color: '#e4e4e7',
    fontSize: 14,
    fontWeight: '600',
  },
});
