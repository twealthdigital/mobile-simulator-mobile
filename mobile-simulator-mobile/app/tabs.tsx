import React from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useBrowser } from '../src/context/BrowserContext';
import { formatDisplayHost } from '../src/core/browserUtils';

export default function TabsSwitcherScreen() {
  const router = useRouter();
  const { state, dispatch, openNewTab, selectTab, closeTab } = useBrowser();

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>{state.tabs.length} Tabs</Text>
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => {
              openNewTab({ incognito: true });
              router.back();
            }}
            style={styles.iconPill}
            accessibilityLabel="New incognito tab"
          >
            <Ionicons name="eye-off-outline" size={18} color="#a78bfa" />
          </Pressable>
          <Pressable
            onPress={() => {
              openNewTab({ incognito: false });
              router.back();
            }}
            style={styles.newTabBtn}
          >
            <Ionicons name="add" size={18} color="#ffffff" />
            <Text style={styles.newTabText}>New Tab</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={state.tabs}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.columnRow}
        renderItem={({ item }) => {
          const isActive = item.id === state.activeTabId;
          return (
            <Pressable
              onPress={() => {
                selectTab(item.id);
                router.back();
              }}
              style={[
                styles.tabCard,
                isActive && styles.tabCardActive,
                item.incognito && styles.tabCardIncognito,
              ]}
            >
              <View style={styles.tabCardHeader}>
                <Ionicons
                  name={item.incognito ? 'eye-off-outline' : 'globe-outline'}
                  size={15}
                  color={item.incognito ? '#a78bfa' : '#38bdf8'}
                />
                <Text numberOfLines={1} style={styles.tabTitle}>
                  {item.title || formatDisplayHost(item.url)}
                </Text>
                <Pressable
                  onPress={() => closeTab(item.id)}
                  hitSlop={10}
                  accessibilityLabel={`Close ${item.title}`}
                >
                  <Ionicons name="close" size={17} color="#a1a1aa" />
                </Pressable>
              </View>
              <View style={styles.tabPreview}>
                <Text numberOfLines={2} style={styles.tabUrl}>
                  {item.url}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />

      <View style={styles.footer}>
        <Pressable
          onPress={() => dispatch({ type: 'CLOSE_ALL_TABS' })}
          style={styles.footerBtn}
        >
          <Text style={styles.dangerText}>Close All</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={styles.doneBtn}>
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#07080c',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  title: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(167, 139, 250, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0ea5e9',
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
  },
  newTabText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  grid: {
    padding: 14,
    gap: 12,
  },
  columnRow: {
    gap: 12,
  },
  tabCard: {
    flex: 1,
    minHeight: 150,
    borderRadius: 18,
    backgroundColor: '#12141a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  tabCardActive: {
    borderColor: '#38bdf8',
    borderWidth: 1.6,
  },
  tabCardIncognito: {
    backgroundColor: '#181426',
  },
  tabCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  tabTitle: {
    flex: 1,
    color: '#f4f4f5',
    fontSize: 12,
    fontWeight: '600',
  },
  tabPreview: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  tabUrl: {
    color: '#a1a1aa',
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  footerBtn: {
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  dangerText: {
    color: '#fb7185',
    fontSize: 14,
    fontWeight: '600',
  },
  doneBtn: {
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  doneText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
