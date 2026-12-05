import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BookmarkItem,
  WebSearchImageItem,
  WebSearchResultItem,
} from '../core/browserTypes';
import { fetchLiveWebSearch } from '../core/webSearch';

const STUDIO_HERO = require('../../assets/studio-pavilion.jpg');

interface BuiltinMobilePagesProps {
  url: string;
  incognito: boolean;
  bookmarks: BookmarkItem[];
  notesText: string;
  onChangeNotes: (text: string) => void;
  onNavigate: (urlOrQuery: string) => void;
  onScrollY?: (scrollY: number) => void;
  onSurfaceTheme?: (isLight: boolean) => void;
}

const LAB_CARDS = [
  {
    tag: 'Native Touch',
    title: 'Hardware-Accelerated Scroll',
    summary:
      'Swipe horizontally across cards and vertically through content using native mobile inertia physics.',
  },
  {
    tag: 'iPhone Safari UA',
    title: 'Mobile Viewport Parity',
    summary:
      'Websites receive the iPhone Safari mobile user-agent and viewport scale by default.',
  },
  {
    tag: 'Native Keyboard',
    title: 'System Keyboard Input',
    summary:
      'Focusing any input field invokes your phone’s native keyboard with autofill and gestures.',
  },
];

export function BuiltinMobilePages({
  url,
  incognito,
  bookmarks,
  notesText,
  onChangeNotes,
  onNavigate,
  onScrollY,
  onSurfaceTheme,
}: BuiltinMobilePagesProps) {
  useEffect(() => {
    onSurfaceTheme?.(url === 'sim://shop');
  }, [url, onSurfaceTheme]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScrollY?.(e.nativeEvent.contentOffset.y);
  };

  if (url.startsWith('sim://search')) {
    const qIndex = url.indexOf('?q=');
    const query =
      qIndex !== -1 ? decodeURIComponent(url.slice(qIndex + 3)) : '';
    return (
      <LiveSearchView
        query={query}
        onNavigate={onNavigate}
        onScrollY={onScrollY}
      />
    );
  }

  if (url === 'sim://lab') {
    return <TouchLabView onNavigate={onNavigate} onScroll={handleScroll} />;
  }

  if (url === 'sim://shop') {
    return <TitaniumStudioView onNavigate={onNavigate} onScroll={handleScroll} />;
  }

  if (url === 'sim://notes') {
    return (
      <LiquidNotesView
        notesText={notesText}
        onChangeNotes={onChangeNotes}
        onNavigate={onNavigate}
      />
    );
  }

  // sim://home (Start Page)
  return (
    <ScrollView
      style={styles.darkPage}
      contentContainerStyle={styles.homeContent}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.homeHero}>
        <View
          style={[
            styles.homeIconBadge,
            incognito && styles.homeIconBadgeIncognito,
          ]}
        >
          <Ionicons
            name={incognito ? 'eye-off-outline' : 'compass-outline'}
            size={28}
            color={incognito ? '#a78bfa' : '#38bdf8'}
          />
        </View>
        <Text style={styles.homeTitle}>
          {incognito ? 'Incognito Tab' : 'Search on mobile'}
        </Text>
        <Text style={styles.homeSubtitle}>
          {incognito
            ? 'Pages you view in this tab won’t be saved to browsing history.'
            : 'iPhone Safari viewport · Native touch & keyboard · Adaptive Liquid Glass'}
        </Text>
      </View>

      {/* Bookmarks Grid */}
      <View style={styles.sectionBlock}>
        <Text style={styles.sectionLabel}>Favorites</Text>
        <View style={styles.favoritesGrid}>
          {bookmarks.slice(0, 8).map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onNavigate(item.url)}
              style={({ pressed }) => [
                styles.favoriteCard,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.favoriteIconBox}>
                <Ionicons
                  name={
                    item.url === 'sim://lab'
                      ? 'flask-outline'
                      : item.url === 'sim://shop'
                        ? 'aperture-outline'
                        : item.url === 'sim://notes'
                          ? 'document-text-outline'
                          : 'globe-outline'
                  }
                  size={20}
                  color="#38bdf8"
                />
              </View>
              <Text numberOfLines={1} style={styles.favoriteTitle}>
                {item.title}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Built-in Interactive Modules */}
      <View style={styles.sectionBlock}>
        <Text style={styles.sectionLabel}>Quick Destinations</Text>
        <View style={styles.quickList}>
          <QuickRow
            icon="flask-outline"
            title="Touch, Keyboard & Swipe Lab"
            subtitle="sim://lab — Native keyboard forms & horizontal swipe cards"
            onPress={() => onNavigate('sim://lab')}
          />
          <QuickRow
            icon="aperture-outline"
            title="Titanium Studio"
            subtitle="sim://shop — Light-surface adaptive Liquid Glass showcase"
            onPress={() => onNavigate('sim://shop')}
          />
          <QuickRow
            icon="document-text-outline"
            title="Liquid Notes"
            subtitle="sim://notes — Persistent mobile scratchpad"
            onPress={() => onNavigate('sim://notes')}
          />
        </View>
      </View>
    </ScrollView>
  );
}

function QuickRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.quickRow, pressed && styles.cardPressed]}
    >
      <View style={styles.quickRowIcon}>
        <Ionicons name={icon} size={18} color="#38bdf8" />
      </View>
      <View style={styles.quickRowText}>
        <Text style={styles.quickRowTitle}>{title}</Text>
        <Text numberOfLines={1} style={styles.quickRowSub}>
          {subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#71717a" />
    </Pressable>
  );
}

function LiveSearchView({
  query,
  onNavigate,
  onScrollY,
}: {
  query: string;
  onNavigate: (url: string) => void;
  onScrollY?: (y: number) => void;
}) {
  const [tab, setTab] = useState<'all' | 'images' | 'sites'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<WebSearchResultItem[]>([]);
  const [images, setImages] = useState<WebSearchImageItem[]>([]);
  const [selectedImage, setSelectedImage] = useState<WebSearchImageItem | null>(
    null
  );

  useEffect(() => {
    setSelectedImage(null);
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchLiveWebSearch(query || 'apple iphone')
      .then((res) => {
        if (cancelled) return;
        setResults(res.results);
        setImages(res.images);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch live search results.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  if (selectedImage) {
    return (
      <ScrollView
        style={styles.darkPage}
        contentContainerStyle={styles.searchContainer}
      >
        <Pressable
          onPress={() => setSelectedImage(null)}
          style={styles.backLink}
        >
          <Ionicons name="arrow-back" size={16} color="#38bdf8" />
          <Text style={styles.backLinkText}>Back to results</Text>
        </Pressable>

        <View style={styles.imagePreviewCard}>
          <Image
            source={{ uri: selectedImage.fullUrl || selectedImage.thumbUrl }}
            style={styles.imagePreviewFull}
            resizeMode="contain"
          />
          <View style={styles.imagePreviewMeta}>
            <Text style={styles.resultDomain}>{selectedImage.domain}</Text>
            <Text style={styles.resultTitle}>{selectedImage.title}</Text>
            <Pressable
              onPress={() => onNavigate(selectedImage.pageUrl)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Visit Real Website</Text>
              <Ionicons name="open-outline" size={15} color="#ffffff" />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.darkPage}
      contentContainerStyle={styles.searchContainer}
      onScroll={(e) => onScrollY?.(e.nativeEvent.contentOffset.y)}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
    >
      {/* Clean query indicator and category tabs (search input stays below in iPhone bar) */}
      <View style={styles.searchHeader}>
        <Text numberOfLines={1} style={styles.mutedText}>
          Results for <Text style={styles.resultTitle}>{query || 'apple iphone'}</Text>
        </Text>

        <View style={styles.tabRow}>
          {(['all', 'images', 'sites'] as const).map((t) => {
            const active = tab === t;
            return (
              <Pressable
                key={t}
                onPress={() => setTab(t)}
                style={[styles.filterTab, active && styles.filterTabActive]}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    active && styles.filterTabTextActive,
                  ]}
                >
                  {t === 'all' ? 'All' : t === 'images' ? 'Images' : 'Websites'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color="#38bdf8" />
          <Text style={styles.mutedText}>Searching the web...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Search unavailable</Text>
          <Text style={styles.mutedText}>{error}</Text>
          <Pressable
            onPress={() =>
              onNavigate(
                `https://www.bing.com/search?q=${encodeURIComponent(query)}`
              )
            }
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Open Bing in WebView</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.resultsList}>
          {(tab === 'all' || tab === 'images') && images.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.imageStrip}
            >
              {images.slice(0, tab === 'images' ? 16 : 6).map((img, i) => (
                <Pressable
                  key={`${img.thumbUrl}-${i}`}
                  onPress={() => setSelectedImage(img)}
                  style={styles.thumbCard}
                >
                  <Image
                    source={{ uri: img.thumbUrl }}
                    style={styles.thumbImg}
                    resizeMode="cover"
                  />
                  <Text numberOfLines={1} style={styles.thumbDomain}>
                    {img.domain}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          {tab !== 'images' &&
            results.map((item) => (
              <Pressable
                key={item.url}
                onPress={() => onNavigate(item.url)}
                style={({ pressed }) => [
                  styles.resultCard,
                  pressed && styles.cardPressed,
                ]}
              >
                <Text style={styles.resultDomain}>{item.domain}</Text>
                <Text style={styles.resultTitle}>{item.title}</Text>
                <Text numberOfLines={2} style={styles.resultSnippet}>
                  {item.snippet}
                </Text>
              </Pressable>
            ))}

          {results.length === 0 && images.length === 0 && (
            <View style={styles.centerBox}>
              <Text style={styles.mutedText}>
                No results found for "{query}".
              </Text>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

function TouchLabView({
  onNavigate,
  onScroll,
}: {
  onNavigate: (url: string) => void;
  onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
}) {
  const [activeCard, setActiveCard] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <ScrollView
      style={styles.darkPage}
      contentContainerStyle={styles.labContent}
      onScroll={onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.labHeader}>
        <View>
          <Text style={styles.kicker}>Interactive Test Suite</Text>
          <Text style={styles.h1}>Touch, Keyboard & Swipe Lab</Text>
        </View>
        <Pressable
          onPress={() => onNavigate('sim://home')}
          style={styles.secondaryChip}
        >
          <Text style={styles.secondaryChipText}>Home</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardCarousel}
      >
        {LAB_CARDS.map((card, idx) => (
          <Pressable
            key={card.title}
            onPress={() => setActiveCard(idx)}
            style={[
              styles.swipeCard,
              activeCard === idx && styles.swipeCardActive,
            ]}
          >
            <Text style={styles.kicker}>{card.tag}</Text>
            <Text style={styles.cardHeading}>{card.title}</Text>
            <Text style={styles.cardBody}>{card.summary}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.formCard}>
        <Text style={styles.cardHeading}>Native Keyboard Input Target</Text>
        <TextInput
          value={name}
          onChangeText={(t) => {
            setName(t);
            setSubmitted(false);
          }}
          placeholder="Full Name"
          placeholderTextColor="#71717a"
          style={styles.formInput}
        />
        <TextInput
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setSubmitted(false);
          }}
          placeholder="Developer Email"
          placeholderTextColor="#71717a"
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.formInput}
        />
        <TextInput
          value={notes}
          onChangeText={(t) => {
            setNotes(t);
            setSubmitted(false);
          }}
          placeholder="Type using your phone keyboard..."
          placeholderTextColor="#71717a"
          multiline
          numberOfLines={3}
          style={[styles.formInput, styles.formTextarea]}
        />
        <Pressable
          onPress={() => setSubmitted(true)}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>Submit Test Form</Text>
        </Pressable>

        {submitted && (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={18} color="#34d399" />
            <Text style={styles.successText}>
              Saved entry for {name || 'Mobile User'} ({email || 'no email'})
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function TitaniumStudioView({
  onNavigate,
  onScroll,
}: {
  onNavigate: (url: string) => void;
  onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
}) {
  const [saved, setSaved] = useState(false);

  return (
    <ScrollView
      style={styles.lightPage}
      contentContainerStyle={styles.shopContent}
      onScroll={onScroll}
      scrollEventThrottle={16}
    >
      <View style={styles.shopHeader}>
        <View>
          <Text style={styles.lightSub}>Architectural Edition</Text>
          <Text style={styles.lightH1}>Titanium Studio</Text>
        </View>
        <Pressable
          onPress={() => onNavigate('sim://home')}
          style={styles.lightBackBtn}
        >
          <Text style={styles.lightBackText}>Back</Text>
        </Pressable>
      </View>

      <View style={styles.shopCard}>
        <Image
          source={STUDIO_HERO}
          style={styles.shopHeroImg}
          resizeMode="cover"
        />
        <View style={styles.shopCardBody}>
          <Text style={styles.lightSub}>Pavilion 04 · Kyoto & Cupertino</Text>
          <Text style={styles.lightH2}>
            Brushed Titanium & Low-Iron Glass
          </Text>
          <Text style={styles.lightBody}>
            Demonstrates crisp mobile typography, hairline dividers, and
            automatic light-surface Liquid Glass toolbar adaptation.
          </Text>
          <Pressable
            onPress={() => setSaved(true)}
            style={styles.lightPrimaryBtn}
          >
            <Text style={styles.lightPrimaryText}>
              {saved ? 'Saved to Reading List' : 'Save Monograph'}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

function LiquidNotesView({
  notesText,
  onChangeNotes,
  onNavigate,
}: {
  notesText: string;
  onChangeNotes: (t: string) => void;
  onNavigate: (url: string) => void;
}) {
  return (
    <View style={styles.notesPage}>
      <View style={styles.labHeader}>
        <Text style={styles.h1}>Liquid Notes</Text>
        <Pressable
          onPress={() => onNavigate('sim://home')}
          style={styles.secondaryChip}
        >
          <Text style={styles.secondaryChipText}>Done</Text>
        </Pressable>
      </View>
      <TextInput
        value={notesText}
        onChangeText={onChangeNotes}
        multiline
        textAlignVertical="top"
        placeholder="Write notes using your native keyboard..."
        placeholderTextColor="#71717a"
        style={styles.notesEditor}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  darkPage: {
    flex: 1,
    backgroundColor: '#07080c',
  },
  lightPage: {
    flex: 1,
    backgroundColor: '#f5f5f7',
  },
  homeContent: {
    padding: 20,
    paddingTop: 32,
    paddingBottom: 48,
    gap: 28,
  },
  homeHero: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  homeIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeIconBadgeIncognito: {
    backgroundColor: 'rgba(167, 139, 250, 0.14)',
    borderColor: 'rgba(167, 139, 250, 0.35)',
  },
  homeTitle: {
    color: '#f4f4f5',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  homeSubtitle: {
    color: '#a1a1aa',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 300,
  },
  sectionBlock: {
    gap: 12,
  },
  sectionLabel: {
    color: '#a1a1aa',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  favoritesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  favoriteCard: {
    width: '23%',
    minWidth: 74,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  favoriteIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteTitle: {
    color: '#e4e4e7',
    fontSize: 11,
    fontWeight: '500',
  },
  quickList: {
    gap: 8,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  quickRowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRowText: {
    flex: 1,
    gap: 2,
  },
  quickRowTitle: {
    color: '#f4f4f5',
    fontSize: 14,
    fontWeight: '600',
  },
  quickRowSub: {
    color: '#a1a1aa',
    fontSize: 12,
  },
  cardPressed: {
    opacity: 0.72,
  },
  searchContainer: {
    padding: 14,
    paddingBottom: 40,
    gap: 14,
  },
  searchHeader: {
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  filterTabActive: {
    backgroundColor: '#ffffff',
  },
  filterTabText: {
    color: '#d4d4d8',
    fontSize: 12,
    fontWeight: '600',
  },
  filterTabTextActive: {
    color: '#09090b',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  mutedText: {
    color: '#a1a1aa',
    fontSize: 13,
  },
  errorBox: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
    gap: 10,
  },
  errorTitle: {
    color: '#fda4af',
    fontSize: 15,
    fontWeight: '600',
  },
  resultsList: {
    gap: 10,
  },
  imageStrip: {
    gap: 10,
    paddingVertical: 4,
  },
  thumbCard: {
    width: 140,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#12141a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  thumbImg: {
    width: 140,
    height: 98,
  },
  thumbDomain: {
    color: '#d4d4d8',
    fontSize: 11,
    padding: 6,
  },
  resultCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 4,
  },
  resultDomain: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '600',
  },
  resultTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  resultSnippet: {
    color: '#a1a1aa',
    fontSize: 13,
    lineHeight: 18,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  backLinkText: {
    color: '#38bdf8',
    fontSize: 13,
    fontWeight: '600',
  },
  imagePreviewCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#12141a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  imagePreviewFull: {
    width: '100%',
    height: 280,
    backgroundColor: '#000000',
  },
  imagePreviewMeta: {
    padding: 16,
    gap: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0ea5e9',
    borderRadius: 14,
    height: 44,
    paddingHorizontal: 16,
    marginTop: 4,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  labContent: {
    padding: 16,
    paddingBottom: 44,
    gap: 18,
  },
  labHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kicker: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '600',
  },
  h1: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },
  secondaryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  secondaryChipText: {
    color: '#e4e4e7',
    fontSize: 12,
    fontWeight: '600',
  },
  cardCarousel: {
    gap: 12,
  },
  swipeCard: {
    width: 256,
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#12141a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 6,
  },
  swipeCardActive: {
    borderColor: 'rgba(56, 189, 248, 0.55)',
  },
  cardHeading: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  cardBody: {
    color: '#a1a1aa',
    fontSize: 13,
    lineHeight: 18,
  },
  formCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#12141a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 12,
  },
  formInput: {
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#ffffff',
    fontSize: 14,
  },
  formTextarea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.3)',
  },
  successText: {
    color: '#6ee7b7',
    fontSize: 12,
    flex: 1,
  },
  shopContent: {
    paddingBottom: 44,
  },
  shopHeader: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e4e4e7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lightSub: {
    color: '#71717a',
    fontSize: 12,
    fontWeight: '500',
  },
  lightH1: {
    color: '#09090b',
    fontSize: 20,
    fontWeight: '700',
  },
  lightH2: {
    color: '#09090b',
    fontSize: 17,
    fontWeight: '700',
  },
  lightBody: {
    color: '#52525b',
    fontSize: 13,
    lineHeight: 19,
  },
  lightBackBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f4f4f5',
  },
  lightBackText: {
    color: '#18181b',
    fontSize: 12,
    fontWeight: '600',
  },
  shopCard: {
    margin: 16,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e4e4e7',
  },
  shopHeroImg: {
    width: '100%',
    height: 210,
  },
  shopCardBody: {
    padding: 16,
    gap: 8,
  },
  lightPrimaryBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#09090b',
  },
  lightPrimaryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  notesPage: {
    flex: 1,
    backgroundColor: '#121318',
    padding: 16,
    gap: 14,
  },
  notesEditor: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: '#1a1c24',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 16,
    color: '#f4f4f5',
    fontSize: 15,
    lineHeight: 22,
  },
});
