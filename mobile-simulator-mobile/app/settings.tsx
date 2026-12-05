import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useBrowser } from '../src/context/BrowserContext';
import { SearchEngineId, ZoomPercent } from '../src/core/browserTypes';
import { IPHONE_SAFARI_USER_AGENT } from '../src/core/browserUtils';

const SEARCH_ENGINES: { id: SearchEngineId; label: string }[] = [
  { id: 'live', label: 'Built-in Live' },
  { id: 'duckduckgo', label: 'DuckDuckGo' },
  { id: 'google', label: 'Google' },
  { id: 'bing', label: 'Bing' },
];

const ZOOM_LEVELS: ZoomPercent[] = [85, 100, 115, 125];

export default function SettingsScreen() {
  const { state, updateSettings, dispatch, triggerClearWebCache } = useBrowser();
  const { settings } = state;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.sectionTitle}>Toolbar & Layout</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.label}>Address bar position</Text>
            <Text style={styles.sub}>
              {settings.toolbarPosition === 'bottom'
                ? 'Bottom (iPhone Liquid Glass)'
                : 'Top (Chrome Classic)'}
            </Text>
          </View>
          <View style={styles.segmented}>
            {(['bottom', 'top'] as const).map((pos) => (
              <Pressable
                key={pos}
                onPress={() => updateSettings({ toolbarPosition: pos })}
                style={[
                  styles.segBtn,
                  settings.toolbarPosition === pos && styles.segBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    settings.toolbarPosition === pos && styles.segTextActive,
                  ]}
                >
                  {pos === 'bottom' ? 'Bottom' : 'Top'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.label}>Auto-hide toolbar on scroll</Text>
            <Text style={styles.sub}>Collapse address bar when scrolling down</Text>
          </View>
          <Switch
            value={settings.autoHideToolbar}
            onValueChange={(v) => updateSettings({ autoHideToolbar: v })}
            trackColor={{ false: '#27272a', true: '#0ea5e9' }}
            thumbColor="#ffffff"
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Search Engine</Text>
      <View style={styles.card}>
        <View style={styles.chipGrid}>
          {SEARCH_ENGINES.map((eng) => {
            const active = settings.searchEngine === eng.id;
            return (
              <Pressable
                key={eng.id}
                onPress={() => updateSettings({ searchEngine: eng.id })}
                style={[styles.choiceChip, active && styles.choiceChipActive]}
              >
                <Text
                  style={[
                    styles.choiceChipText,
                    active && styles.choiceChipTextActive,
                  ]}
                >
                  {eng.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Text style={styles.sectionTitle}>iPhone Safari Environment</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.label}>Identify as iPhone Safari</Text>
            <Text style={styles.sub} numberOfLines={2}>
              {settings.userAgentMode === 'iphone'
                ? IPHONE_SAFARI_USER_AGENT
                : 'Using Desktop Chrome User-Agent'}
            </Text>
          </View>
          <Switch
            value={settings.userAgentMode === 'iphone'}
            onValueChange={(v) =>
              updateSettings({ userAgentMode: v ? 'iphone' : 'desktop' })
            }
            trackColor={{ false: '#27272a', true: '#0ea5e9' }}
            thumbColor="#ffffff"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.label}>Page Zoom</Text>
            <Text style={styles.sub}>Scale website viewport density</Text>
          </View>
          <View style={styles.segmented}>
            {ZOOM_LEVELS.map((z) => (
              <Pressable
                key={z}
                onPress={() => updateSettings({ zoomPercent: z })}
                style={[
                  styles.segBtn,
                  settings.zoomPercent === z && styles.segBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    settings.zoomPercent === z && styles.segTextActive,
                  ]}
                >
                  {z}%
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Privacy & Data</Text>
      <View style={styles.card}>
        <Pressable
          onPress={() => {
            triggerClearWebCache();
            Alert.alert('Cleared', 'Browsing history and session cache cleared.');
          }}
          style={styles.actionRow}
        >
          <Text style={styles.dangerLabel}>Clear Browsing History & Cache</Text>
        </Pressable>
        <View style={styles.divider} />
        <Pressable
          onPress={() => {
            dispatch({ type: 'RESET_SETTINGS' });
          }}
          style={styles.actionRow}
        >
          <Text style={styles.label}>Reset Browser Settings to Defaults</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#07080c',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 12,
  },
  sectionTitle: {
    color: '#a1a1aa',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: 18,
    backgroundColor: '#12141a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: '#f4f4f5',
    fontSize: 14,
    fontWeight: '600',
  },
  sub: {
    color: '#a1a1aa',
    fontSize: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 8,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    padding: 2,
    gap: 2,
  },
  segBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  segBtnActive: {
    backgroundColor: '#0ea5e9',
  },
  segText: {
    color: '#a1a1aa',
    fontSize: 12,
    fontWeight: '600',
  },
  segTextActive: {
    color: '#ffffff',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 4,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  choiceChipActive: {
    backgroundColor: 'rgba(14, 165, 233, 0.18)',
    borderColor: '#38bdf8',
  },
  choiceChipText: {
    color: '#d4d4d8',
    fontSize: 13,
    fontWeight: '500',
  },
  choiceChipTextActive: {
    color: '#38bdf8',
    fontWeight: '600',
  },
  actionRow: {
    paddingVertical: 10,
  },
  dangerLabel: {
    color: '#fb7185',
    fontSize: 14,
    fontWeight: '600',
  },
});
