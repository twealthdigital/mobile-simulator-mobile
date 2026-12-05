import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserAgentMode } from '../core/browserTypes';
import { DEFAULT_HOME_URL } from '../core/browserUtils';

interface BrowserMenuSheetProps {
  visible: boolean;
  currentUrl: string;
  currentTitle: string;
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
  onNavigateBuiltin: (url: string) => void;
}

export function BrowserMenuSheet({
  visible,
  currentUrl,
  currentTitle,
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
  onNavigateBuiltin,
}: BrowserMenuSheetProps) {
  const isHome = currentUrl === DEFAULT_HOME_URL;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${currentTitle} — ${currentUrl}`,
        url: currentUrl,
      });
    } catch {
      // User dismissed share sheet
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={styles.sheet}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Top Quick Action Bar (Chrome-style icon strip) */}
          <View style={styles.quickActionRow}>
            <Pressable
              disabled={!canGoForward}
              onPress={() => {
                onForward();
                onClose();
              }}
              style={[styles.quickBtn, !canGoForward && styles.disabled]}
              accessibilityLabel="Forward"
            >
              <Ionicons name="arrow-forward" size={20} color="#f4f4f5" />
            </Pressable>

            <Pressable
              disabled={isHome}
              onPress={() => {
                onToggleBookmark();
                onClose();
              }}
              style={[styles.quickBtn, isHome && styles.disabled]}
              accessibilityLabel="Bookmark page"
            >
              <Ionicons
                name={isBookmarked ? 'star' : 'star-outline'}
                size={20}
                color={isBookmarked ? '#38bdf8' : '#f4f4f5'}
              />
            </Pressable>

            <Pressable
              onPress={handleShare}
              style={styles.quickBtn}
              accessibilityLabel="Share page"
            >
              <Ionicons name="share-outline" size={20} color="#f4f4f5" />
            </Pressable>

            <Pressable
              onPress={() => {
                onNavigateBuiltin(DEFAULT_HOME_URL);
                onClose();
              }}
              style={styles.quickBtn}
              accessibilityLabel="Start page"
            >
              <Ionicons name="home-outline" size={20} color="#f4f4f5" />
            </Pressable>

            <Pressable
              onPress={() => {
                onReload();
                onClose();
              }}
              style={styles.quickBtn}
              accessibilityLabel="Reload"
            >
              <Ionicons name="refresh" size={20} color="#f4f4f5" />
            </Pressable>
          </View>

          <ScrollView style={styles.menuScroll} showsVerticalScrollIndicator={false}>
            <MenuRow
              icon="add-circle-outline"
              label="New Tab"
              onPress={() => {
                onNewTab(false);
                onClose();
              }}
            />
            <MenuRow
              icon="eye-off-outline"
              label="New Incognito Tab"
              iconColor="#a78bfa"
              onPress={() => {
                onNewTab(true);
                onClose();
              }}
            />
            <View style={styles.divider} />

            <MenuRow
              icon="bookmarks-outline"
              label="Bookmarks"
              onPress={() => {
                onClose();
                onOpenBookmarks();
              }}
            />
            <MenuRow
              icon="time-outline"
              label="History"
              onPress={() => {
                onClose();
                onOpenHistory();
              }}
            />

            <View style={styles.divider} />

            {/* Desktop site / iPhone Safari UA toggle */}
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <Ionicons
                  name={
                    userAgentMode === 'desktop'
                      ? 'desktop-outline'
                      : 'phone-portrait-outline'
                  }
                  size={20}
                  color="#38bdf8"
                />
                <View>
                  <Text style={styles.rowLabel}>Desktop site</Text>
                  <Text style={styles.rowSub}>
                    {userAgentMode === 'desktop'
                      ? 'Chrome Desktop User-Agent'
                      : 'iPhone 18 Safari Mobile User-Agent'}
                  </Text>
                </View>
              </View>
              <Switch
                value={userAgentMode === 'desktop'}
                onValueChange={onToggleUserAgent}
                trackColor={{ false: '#27272a', true: '#0ea5e9' }}
                thumbColor="#ffffff"
              />
            </View>

            {/* Chrome-style Top vs Bottom address bar switch */}
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <Ionicons name="swap-vertical-outline" size={20} color="#a1a1aa" />
                <View>
                  <Text style={styles.rowLabel}>Address bar at top</Text>
                  <Text style={styles.rowSub}>
                    {toolbarPosition === 'top'
                      ? 'Chrome top omnibox'
                      : 'iPhone bottom Liquid Glass bar'}
                  </Text>
                </View>
              </View>
              <Switch
                value={toolbarPosition === 'top'}
                onValueChange={onToggleToolbarPosition}
                trackColor={{ false: '#27272a', true: '#0ea5e9' }}
                thumbColor="#ffffff"
              />
            </View>

            <View style={styles.divider} />

            <Text style={styles.sectionHeader}>Built-in Destinations</Text>
            <MenuRow
              icon="flask-outline"
              label="Touch & Input Lab"
              subtitle="sim://lab"
              onPress={() => {
                onNavigateBuiltin('sim://lab');
                onClose();
              }}
            />
            <MenuRow
              icon="aperture-outline"
              label="Titanium Studio"
              subtitle="sim://shop"
              onPress={() => {
                onNavigateBuiltin('sim://shop');
                onClose();
              }}
            />
            <MenuRow
              icon="document-text-outline"
              label="Liquid Notes"
              subtitle="sim://notes"
              onPress={() => {
                onNavigateBuiltin('sim://notes');
                onClose();
              }}
            />

            <View style={styles.divider} />

            <MenuRow
              icon="settings-outline"
              label="Settings"
              onPress={() => {
                onClose();
                onOpenSettings();
              }}
            />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function MenuRow({
  icon,
  label,
  subtitle,
  iconColor = '#e4e4e7',
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  iconColor?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, pressed && styles.menuRowPressed]}
    >
      <Ionicons name={icon} size={20} color={iconColor} style={styles.menuIcon} />
      <View style={styles.menuTextCol}>
        <Text style={styles.rowLabel}>{label}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.56)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  sheet: {
    backgroundColor: '#12141a',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    maxHeight: '80%',
    overflow: 'hidden',
    paddingBottom: 8,
  },
  quickActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  quickBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
  menuScroll: {
    paddingHorizontal: 8,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  menuRowPressed: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  menuIcon: {
    marginRight: 14,
  },
  menuTextCol: {
    flex: 1,
  },
  rowLabel: {
    color: '#f4f4f5',
    fontSize: 15,
    fontWeight: '500',
  },
  rowSub: {
    color: '#a1a1aa',
    fontSize: 12,
    marginTop: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingHorizontal: 12,
    gap: 12,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 6,
    marginHorizontal: 12,
  },
  sectionHeader: {
    color: '#71717a',
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 4,
  },
});
