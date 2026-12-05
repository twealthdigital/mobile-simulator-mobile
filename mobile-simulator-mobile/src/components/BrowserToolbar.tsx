import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  DEFAULT_HOME_URL,
  formatDisplayHost,
} from '../core/browserUtils';

interface BrowserToolbarProps {
  url: string;
  isLoading: boolean;
  loadProgress: number;
  canGoBack: boolean;
  canGoForward: boolean;
  tabCount: number;
  incognito: boolean;
  position: 'bottom' | 'top';
  isLightSurface: boolean;
  collapsed: boolean;
  onSubmitInput: (value: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onStopLoading: () => void;
  onOpenTabs: () => void;
  onOpenMenu: () => void;
  onFocusChange?: (focused: boolean) => void;
}

export function BrowserToolbar({
  url,
  isLoading,
  loadProgress,
  canGoBack,
  canGoForward,
  tabCount,
  incognito,
  position,
  isLightSurface,
  collapsed,
  onSubmitInput,
  onBack,
  onForward,
  onReload,
  onStopLoading,
  onOpenTabs,
  onOpenMenu,
  onFocusChange,
}: BrowserToolbarProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<TextInput>(null);
  const animValue = useRef(new Animated.Value(1)).current;

  const isHome = url === DEFAULT_HOME_URL;

  useEffect(() => {
    if (!focused) {
      setDraft(isHome ? '' : formatDisplayHost(url));
    }
  }, [url, isHome, focused]);

  useEffect(() => {
    Animated.timing(animValue, {
      toValue: collapsed && !focused ? 0 : 1,
      duration: 210,
      useNativeDriver: true,
    }).start();
  }, [collapsed, focused, animValue]);

  const handleFocus = () => {
    setFocused(true);
    onFocusChange?.(true);
    setDraft(
      isHome ? '' : url.startsWith('sim://search') ? formatDisplayHost(url) : url
    );
  };

  const handleBlur = () => {
    setFocused(false);
    onFocusChange?.(false);
    setDraft(isHome ? '' : formatDisplayHost(url));
  };

  const handleSubmit = () => {
    const cleaned = draft.trim();
    if (!cleaned) {
      inputRef.current?.blur();
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    onSubmitInput(cleaned);
    inputRef.current?.blur();
  };

  const isLight = isLightSurface && !incognito;
  const fgColor = isLight ? '#09090b' : '#f4f4f5';
  const mutedColor = isLight ? '#52525b' : '#a1a1aa';
  const accentColor = incognito ? '#a78bfa' : '#38bdf8';
  const pillBg = incognito
    ? 'rgba(24, 20, 38, 0.92)'
    : isLight
      ? 'rgba(255, 255, 255, 0.86)'
      : 'rgba(20, 22, 29, 0.88)';
  const pillBorder = incognito
    ? 'rgba(167, 139, 250, 0.28)'
    : isLight
      ? 'rgba(15, 23, 42, 0.12)'
      : 'rgba(255, 255, 255, 0.16)';

  const translateY = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [position === 'bottom' ? 64 : -64, 0],
  });

  const isHttps = url.startsWith('https://') || url.startsWith('sim://');

  return (
    <Animated.View
      pointerEvents={collapsed && !focused ? 'none' : 'auto'}
      style={[
        styles.wrapper,
        position === 'bottom' ? styles.wrapperBottom : styles.wrapperTop,
        {
          opacity: animValue,
          transform: [{ translateY }],
          borderTopColor:
            position === 'bottom'
              ? isLight
                ? 'rgba(0,0,0,0.08)'
                : 'rgba(255,255,255,0.08)'
              : 'transparent',
          borderBottomColor:
            position === 'top'
              ? isLight
                ? 'rgba(0,0,0,0.08)'
                : 'rgba(255,255,255,0.08)'
              : 'transparent',
          backgroundColor: isLight
            ? 'rgba(245, 245, 247, 0.9)'
            : 'rgba(7, 8, 12, 0.92)',
        },
      ]}
    >
      {/* Top or Bottom thin progress bar */}
      {isLoading && (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.max(12, Math.min(100, Math.round(loadProgress * 100)))}%`,
                backgroundColor: accentColor,
              },
            ]}
          />
        </View>
      )}

      <View style={styles.row}>
        {/* Back button */}
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onBack();
          }}
          disabled={!canGoBack}
          accessibilityLabel="Navigate back"
          style={({ pressed }) => [
            styles.iconBtn,
            !canGoBack && styles.disabledBtn,
            pressed && styles.pressedBtn,
          ]}
        >
          <Ionicons name="chevron-back" size={20} color={fgColor} />
        </Pressable>

        {/* Forward button (shown when available or wide screen) */}
        {canGoForward && !focused && (
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onForward();
            }}
            accessibilityLabel="Navigate forward"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressedBtn]}
          >
            <Ionicons name="chevron-forward" size={20} color={fgColor} />
          </Pressable>
        )}

        {/* Liquid Glass Omnibox Pill using native phone keyboard */}
        <View
          style={[
            styles.omniboxContainer,
            {
              backgroundColor: pillBg,
              borderColor: focused ? accentColor : pillBorder,
            },
          ]}
        >
          {Platform.OS === 'ios' && (
            <BlurView
              intensity={42}
              tint={isLight ? 'light' : 'dark'}
              style={StyleSheet.absoluteFill}
            />
          )}

          <View style={styles.omniboxInner}>
            <Ionicons
              name={
                incognito
                  ? 'eye-off-outline'
                  : isHttps
                    ? 'lock-closed'
                    : 'globe-outline'
              }
              size={14}
              color={
                incognito
                  ? '#a78bfa'
                  : isHttps
                    ? isLight
                      ? '#059669'
                      : '#34d399'
                    : accentColor
              }
              style={styles.leadingIcon}
            />

            <TextInput
              ref={inputRef}
              value={draft}
              onChangeText={setDraft}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onSubmitEditing={handleSubmit}
              placeholder="Search or enter URL"
              placeholderTextColor={mutedColor}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="web-search"
              returnKeyType="go"
              selectTextOnFocus
              accessibilityLabel="Browser address and search bar"
              style={[
                styles.input,
                {
                  color: fgColor,
                  textAlign: focused ? 'left' : 'center',
                },
              ]}
            />

            {focused && draft.length > 0 ? (
              <Pressable
                onPress={() => setDraft('')}
                accessibilityLabel="Clear address bar"
                style={styles.trailingIconBtn}
              >
                <Ionicons name="close-circle" size={17} color={mutedColor} />
              </Pressable>
            ) : (
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  isLoading ? onStopLoading() : onReload();
                }}
                accessibilityLabel={isLoading ? 'Stop loading' : 'Reload page'}
                style={styles.trailingIconBtn}
              >
                <Ionicons
                  name={isLoading ? 'close' : 'refresh'}
                  size={17}
                  color={fgColor}
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* Tab Switcher Badge [N] */}
        {!focused && (
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onOpenTabs();
            }}
            accessibilityLabel={`Open tabs switcher (${tabCount} ${tabCount === 1 ? 'tab' : 'tabs'})`}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressedBtn]}
          >
            <View style={[styles.tabBadge, { borderColor: fgColor }]}>
              <Text style={[styles.tabBadgeText, { color: fgColor }]}>
                {tabCount > 99 ? '99' : String(tabCount)}
              </Text>
            </View>
          </Pressable>
        )}

        {/* Chrome-Style More Menu (⋮) */}
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            onOpenMenu();
          }}
          accessibilityLabel="Browser menu and settings"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressedBtn]}
        >
          <Ionicons name="ellipsis-vertical" size={19} color={fgColor} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingHorizontal: 10,
    paddingVertical: 8,
    zIndex: 30,
  },
  wrapperBottom: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  wrapperTop: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  progressFill: {
    height: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  disabledBtn: {
    opacity: 0.3,
  },
  pressedBtn: {
    opacity: 0.65,
  },
  omniboxContainer: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  omniboxInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  leadingIcon: {
    marginRight: 7,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 0,
  },
  trailingIconBtn: {
    width: 30,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
