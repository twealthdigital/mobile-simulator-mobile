import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useBrowser } from '../src/context/BrowserContext';

export default function LibraryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [segment, setSegment] = useState<'bookmarks' | 'history'>(
    params.tab === 'history' ? 'history' : 'bookmarks'
  );
  const { state, dispatch, navigateTo } = useBrowser();

  const items: Array<
    | (typeof state.bookmarks)[number]
    | (typeof state.history)[number]
  > = segment === 'bookmarks' ? state.bookmarks : state.history;

  return (
    <View style={styles.root}>
      <View style={styles.segmentBar}>
        {(['bookmarks', 'history'] as const).map((key) => {
          const active = segment === key;
          return (
            <Pressable
              key={key}
              onPress={() => setSegment(key)}
              style={[styles.segBtn, active && styles.segBtnActive]}
            >
              <Text style={[styles.segText, active && styles.segTextActive]}>
                {key === 'bookmarks' ? 'Bookmarks' : 'History'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList<
        | (typeof state.bookmarks)[number]
        | (typeof state.history)[number]
      >
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              {segment === 'bookmarks'
                ? 'No bookmarks saved yet.'
                : 'No browsing history recorded yet.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              navigateTo(item.url);
              router.back();
            }}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          >
            <View style={styles.rowIcon}>
              <Ionicons
                name={segment === 'bookmarks' ? 'star' : 'time-outline'}
                size={17}
                color="#38bdf8"
              />
            </View>
            <View style={styles.rowBody}>
              <Text numberOfLines={1} style={styles.rowTitle}>
                {item.title}
              </Text>
              <Text numberOfLines={1} style={styles.rowUrl}>
                {item.url}
              </Text>
            </View>
            {segment === 'bookmarks' && (
              <Pressable
                onPress={() =>
                  dispatch({ type: 'REMOVE_BOOKMARK', id: item.id })
                }
                hitSlop={10}
              >
                <Ionicons name="trash-outline" size={17} color="#71717a" />
              </Pressable>
            )}
          </Pressable>
        )}
      />

      {segment === 'history' && state.history.length > 0 && (
        <View style={styles.footer}>
          <Pressable
            onPress={() => dispatch({ type: 'CLEAR_HISTORY' })}
            style={styles.clearBtn}
          >
            <Text style={styles.clearText}>Clear History</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#07080c',
  },
  segmentBar: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  segBtn: {
    flex: 1,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: {
    backgroundColor: '#0ea5e9',
  },
  segText: {
    color: '#a1a1aa',
    fontSize: 13,
    fontWeight: '600',
  },
  segTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: 14,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#12141a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  rowPressed: {
    opacity: 0.7,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: '#f4f4f5',
    fontSize: 14,
    fontWeight: '600',
  },
  rowUrl: {
    color: '#a1a1aa',
    fontSize: 12,
  },
  emptyBox: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    color: '#71717a',
    fontSize: 14,
  },
  footer: {
    padding: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  clearBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: {
    color: '#fb7185',
    fontSize: 14,
    fontWeight: '600',
  },
});
