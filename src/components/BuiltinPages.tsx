import React, { useEffect, useState } from 'react';
import {
  Aperture,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Code2,
  Compass,
  ExternalLink,
  EyeOff,
  FileText,
  FlaskConical,
  Globe,
  Image as ImageIcon,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  BookmarkItem,
  WebSearchImageItem,
  WebSearchResponse,
  WebSearchResultItem,
} from '../core/browserTypes';

interface BuiltinPagesProps {
  url: string;
  incognito: boolean;
  bookmarks: BookmarkItem[];
  notesText: string;
  onChangeNotes: (text: string) => void;
  onNavigate: (urlOrQuery: string) => void;
  onFocusSearchBar: () => void;
}

const LAB_CARDS = [
  {
    tag: 'Native Touch',
    title: 'Hardware-Accelerated Scroll',
    summary:
      'Swipe horizontally across cards and vertically through content using native momentum physics.',
  },
  {
    tag: 'iPhone Safari UA',
    title: 'Mobile Viewport Parity',
    summary:
      'Websites receive the iPhone 18 Safari mobile user-agent and viewport density by default.',
  },
  {
    tag: 'Native Keyboard',
    title: 'System Keyboard Input',
    summary:
      'Focusing any input field invokes the device native keyboard without a simulated overlay.',
  },
];

function SiteFavicon({ src, domain }: { src: string; domain: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className="w-5 h-5 rounded-full bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
        <Globe className="w-3 h-3 text-sky-400" />
      </span>
    );
  }
  return (
    <span className="w-5 h-5 rounded-full bg-white/95 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
      <img
        src={src}
        alt={`${domain} icon`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-3.5 h-3.5 object-contain"
      />
    </span>
  );
}

function LiveSearchPage({
  query,
  onNavigate,
}: {
  query: string;
  onNavigate: (url: string) => void;
}) {
  const [results, setResults] = useState<WebSearchResultItem[]>([]);
  const [images, setImages] = useState<WebSearchImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'images' | 'sites'>('all');
  const [selectedImage, setSelectedImage] = useState<WebSearchImageItem | null>(
    null
  );

  useEffect(() => {
    setSelectedImage(null);
    setSearchError(null);
    setResults([]);
    setImages([]);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    let cancelled = false;
    const cleanQuery = query.trim() || 'apple iphone';

    async function runSearch() {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/web-search?q=${encodeURIComponent(cleanQuery)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error(`Search returned HTTP ${res.status}`);
        }
        const data = (await res.json()) as WebSearchResponse;
        if (cancelled) return;
        setResults(Array.isArray(data.results) ? data.results : []);
        setImages(Array.isArray(data.images) ? data.images : []);
      } catch (err) {
        if (cancelled) return;
        setSearchError(
          err instanceof Error && err.name !== 'AbortError'
            ? err.message
            : 'Unable to fetch live search results right now.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    runSearch();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  if (selectedImage) {
    return (
      <div className="min-h-full bg-[#07080c] text-zinc-100 px-4 py-4">
        <div className="mx-auto max-w-2xl space-y-4">
          <button
            type="button"
            onClick={() => setSelectedImage(null)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 hover:text-sky-300 min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to results
          </button>
          <div className="rounded-3xl overflow-hidden bg-[#12141a] border border-white/10">
            <img
              src={selectedImage.fullUrl}
              alt={selectedImage.title}
              referrerPolicy="no-referrer"
              onError={(e) => {
                const el = e.currentTarget;
                if (el.src !== selectedImage.thumbUrl) {
                  el.src = selectedImage.thumbUrl;
                }
              }}
              className="w-full max-h-[380px] object-contain bg-black"
            />
            <div className="p-4 space-y-3">
              <div>
                <p className="text-xs font-medium text-sky-400">
                  {selectedImage.domain}
                </p>
                <p className="text-sm font-semibold text-white mt-0.5">
                  {selectedImage.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(selectedImage.pageUrl)}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-white transition-colors"
              >
                Visit Real Website
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cleanQuery = query.trim() || 'apple iphone';

  return (
    <div className="min-h-full bg-[#07080c] text-zinc-100 pb-12">
      <div className="sticky top-0 z-20 bg-[#07080c]/90 backdrop-blur-xl border-b border-white/[0.06] px-4 py-3">
        <div className="mx-auto max-w-3xl space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-zinc-400 truncate">
              Results for <span className="font-semibold text-white">{cleanQuery}</span>
            </p>
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  `https://www.bing.com/search?q=${encodeURIComponent(cleanQuery)}`
                )
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-medium text-zinc-300 shrink-0 transition-colors"
            >
              Live Bing
              <ArrowUpRight className="w-3.5 h-3.5 text-sky-400" />
            </button>
          </div>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Search categories">
            {[
              { id: 'all' as const, label: 'All', icon: Sparkles },
              { id: 'images' as const, label: 'Images', icon: ImageIcon },
              { id: 'sites' as const, label: 'Websites', icon: Layers },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-zinc-950'
                      : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 pt-4 space-y-4">
        {loading ? (
          <div className="space-y-3" data-testid="search-loading-skeleton">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="rounded-2xl bg-white/[0.04] border border-white/[0.06] p-4 space-y-2 animate-pulse"
              >
                <div className="h-3 w-32 rounded bg-white/10" />
                <div className="h-4 w-3/4 rounded bg-white/12" />
                <div className="h-3 w-full rounded bg-white/[0.06]" />
              </div>
            ))}
          </div>
        ) : searchError ? (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-400/25 p-4 space-y-2">
            <p className="text-sm font-semibold text-rose-300">Search error</p>
            <p className="text-xs text-zinc-300">{searchError}</p>
          </div>
        ) : (
          <>
            {(activeTab === 'all' || activeTab === 'images') && images.length > 0 && (
              <div
                className={
                  activeTab === 'images'
                    ? 'grid grid-cols-2 sm:grid-cols-3 gap-2.5'
                    : 'flex gap-2.5 overflow-x-auto ios-scroll-hide pb-1'
                }
              >
                {images.slice(0, activeTab === 'images' ? 16 : 6).map((img, idx) => (
                  <button
                    key={`${img.thumbUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`rounded-2xl overflow-hidden bg-[#12141a] border border-white/10 hover:border-sky-400/60 transition-all text-left relative ${
                      activeTab === 'images'
                        ? 'aspect-[4/3]'
                        : 'w-40 h-28 shrink-0'
                    }`}
                  >
                    <img
                      src={img.thumbUrl}
                      alt={img.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
                      <p className="text-[11px] font-medium text-white truncate">
                        {img.domain}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {activeTab !== 'images' && (
              <div className="space-y-2.5" data-testid="search-results-list">
                {results.map((item) => (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => onNavigate(item.url)}
                    className="w-full text-left rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] p-4 space-y-1.5 transition-colors"
                  >
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <SiteFavicon src={item.faviconUrl} domain={item.domain} />
                      <span className="truncate font-medium text-sky-400">
                        {item.domain}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {item.snippet}
                    </p>
                  </button>
                ))}
                {results.length === 0 && (
                  <p className="text-center text-sm text-zinc-500 py-10">
                    No results found for "{cleanQuery}".
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export const BuiltinPages: React.FC<BuiltinPagesProps> = ({
  url,
  incognito,
  bookmarks,
  notesText,
  onChangeNotes,
  onNavigate,
  onFocusSearchBar,
}) => {
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [labName, setLabName] = useState('');
  const [labEmail, setLabEmail] = useState('');
  const [labNotes, setLabNotes] = useState('');
  const [labSubmitted, setLabSubmitted] = useState(false);
  const [studioSaved, setStudioSaved] = useState(false);

  if (url.startsWith('sim://search')) {
    const qIndex = url.indexOf('?q=');
    const query =
      qIndex !== -1 ? decodeURIComponent(url.slice(qIndex + 3)) : '';
    return <LiveSearchPage query={query} onNavigate={onNavigate} />;
  }

  if (url === 'sim://lab') {
    return (
      <div className="min-h-full bg-[#07080c] text-zinc-100 px-4 py-6">
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-sky-400 font-medium">
                Interactive Test Suite
              </p>
              <h1 className="text-xl font-display font-bold text-white">
                Touch, Keyboard &amp; Swipe Lab
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sim://home')}
              className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-zinc-200 transition-colors"
            >
              Home
            </button>
          </div>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Horizontal Swipe Shelf</span>
              <span className="font-mono-tabular">
                Card {activeCardIndex + 1} / {LAB_CARDS.length}
              </span>
            </div>
            <div className="flex gap-3 overflow-x-auto ios-scroll-hide snap-x snap-mandatory pb-1">
              {LAB_CARDS.map((card, idx) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => setActiveCardIndex(idx)}
                  className={`snap-start shrink-0 w-[260px] text-left rounded-2xl p-4 border transition-colors ${
                    activeCardIndex === idx
                      ? 'bg-[#12141a] border-sky-400/55'
                      : 'bg-[#101218] border-white/10'
                  }`}
                >
                  <p className="text-xs text-sky-400 font-medium">{card.tag}</p>
                  <h2 className="text-sm font-semibold text-white mt-1">
                    {card.title}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                    {card.summary}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-[#12141a] border border-white/10 p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-white">
                Native Keyboard Input Target
              </h2>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setLabSubmitted(true);
              }}
              className="space-y-3"
            >
              <div>
                <label htmlFor="lab-name" className="block text-xs text-zinc-400 mb-1">
                  Full Name
                </label>
                <input
                  id="lab-name"
                  type="text"
                  value={labName}
                  onChange={(e) => {
                    setLabName(e.target.value);
                    setLabSubmitted(false);
                  }}
                  placeholder="Enter your name..."
                  className="w-full rounded-xl bg-black/45 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label htmlFor="lab-email" className="block text-xs text-zinc-400 mb-1">
                  Developer Email
                </label>
                <input
                  id="lab-email"
                  type="email"
                  value={labEmail}
                  onChange={(e) => {
                    setLabEmail(e.target.value);
                    setLabSubmitted(false);
                  }}
                  placeholder="alex@studio.dev"
                  className="w-full rounded-xl bg-black/45 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label htmlFor="lab-notes" className="block text-xs text-zinc-400 mb-1">
                  Feedback Message
                </label>
                <textarea
                  id="lab-notes"
                  rows={3}
                  value={labNotes}
                  onChange={(e) => {
                    setLabNotes(e.target.value);
                    setLabSubmitted(false);
                  }}
                  placeholder="Type with your native keyboard..."
                  className="w-full rounded-xl bg-black/45 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
                />
              </div>
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-sm font-semibold text-white transition-colors"
              >
                Submit Test Form
              </button>
            </form>
            {labSubmitted && (
              <div
                data-testid="lab-submitted-banner"
                className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-2.5 text-xs text-emerald-300"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Saved entry for {labName || 'Mobile User'} ({labEmail || 'no email'})
                </span>
              </div>
            )}
          </section>

          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold text-zinc-400">
              Scroll Depth Checkpoints
            </h2>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#101218] border border-white/[0.07] p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-zinc-200">
                    Viewport Checkpoint {idx + 1}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Scroll down to test adaptive toolbar auto-hide
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-zinc-400">
                  #{idx + 1}
                </span>
              </div>
            ))}
          </section>
        </div>
      </div>
    );
  }

  if (url === 'sim://shop') {
    return (
      <div className="min-h-full bg-[#f5f5f7] text-zinc-900 pb-12">
        <div className="px-4 py-3.5 bg-white border-b border-zinc-200">
          <div className="mx-auto max-w-2xl flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-zinc-500">
                Architectural Edition
              </p>
              <h1 className="text-lg font-display font-bold text-zinc-950">
                Titanium Studio
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sim://home')}
              className="min-h-[40px] px-4 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold text-zinc-800 transition-colors"
            >
              Back
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-2xl p-4 space-y-5">
          <div className="rounded-3xl overflow-hidden bg-white border border-zinc-200 shadow-sm">
            <img
              src="/src/assets/images/titanium_studio_pavilion_1796488010209.jpg"
              alt="Sunlit glass and brushed titanium architectural pavilion"
              referrerPolicy="no-referrer"
              className="w-full h-56 sm:h-72 object-cover"
            />
            <div className="p-5 space-y-2.5">
              <p className="text-xs text-zinc-500">
                Pavilion 04 · Kyoto &amp; Cupertino
              </p>
              <h2 className="text-base font-display font-bold text-zinc-950">
                Brushed Titanium &amp; Low-Iron Glass
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Designed to demonstrate crisp mobile typography, hairline surface
                dividers, and automatic light-theme Liquid Glass toolbar adaptation.
              </p>
              <button
                type="button"
                onClick={() => setStudioSaved(true)}
                className="mt-1 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
              >
                {studioSaved ? 'Saved to Reading List' : 'Save Monograph'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (url === 'sim://notes') {
    return (
      <div className="min-h-full bg-[#121318] text-zinc-100 p-4 sm:p-6">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-display font-bold text-white">
              Liquid Notes
            </h1>
            <button
              type="button"
              onClick={() => onNavigate('sim://home')}
              className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-zinc-200"
            >
              Done
            </button>
          </div>
          <label htmlFor="liquid-notes-editor" className="sr-only">
            Liquid Notes Editor
          </label>
          <textarea
            id="liquid-notes-editor"
            rows={14}
            value={notesText}
            onChange={(e) => onChangeNotes(e.target.value)}
            className="w-full rounded-2xl bg-[#191b23] border border-white/10 p-4 text-sm leading-relaxed text-zinc-100 focus:outline-none focus:border-sky-400"
          />
        </div>
      </div>
    );
  }

  if (url === 'sim://repo') {
    return (
      <div className="min-h-full bg-[#07080c] text-zinc-100 px-4 py-6">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/src/assets/images/mobile_browser_icon_1796488009546.jpg"
                alt="Mobile Simulator Browser App Icon"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-2xl border border-white/15 object-cover"
              />
              <div>
                <h1 className="text-lg font-display font-bold text-white">
                  mobile-simulator-mobile
                </h1>
                <p className="text-xs text-zinc-400">
                  React Native · Expo SDK 52 · Expo Router · React Native WebView
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sim://home')}
              className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-zinc-200"
            >
              Home
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#12141a] border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-sky-400">Android APK</p>
              <p className="text-sm font-semibold text-white">
                EAS preview profile
              </p>
              <p className="text-xs text-zinc-400 font-mono-tabular">
                npm run build:apk
              </p>
            </div>
            <div className="rounded-2xl bg-[#12141a] border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-emerald-400">Android AAB</p>
              <p className="text-sm font-semibold text-white">
                EAS production bundle
              </p>
              <p className="text-xs text-zinc-400 font-mono-tabular">
                npm run build:aab
              </p>
            </div>
            <div className="rounded-2xl bg-[#12141a] border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-violet-400">iOS Build</p>
              <p className="text-sm font-semibold text-white">
                Simulator &amp; IPA config
              </p>
              <p className="text-xs text-zinc-400 font-mono-tabular">
                npm run build:ios
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#12141a] border border-white/10 p-4 space-y-2">
            <h2 className="text-sm font-semibold text-white">
              Implemented Cross-Platform Modules
            </h2>
            <ul className="text-xs text-zinc-300 space-y-1.5 font-mono-tabular">
              <li>app/index.tsx — Native WebView + iPhone Safari UA + Adaptive Liquid Glass Bar</li>
              <li>app/tabs.tsx — Multi-tab grid switcher with Incognito mode</li>
              <li>app/settings.tsx — Toolbar position, search engine, UA, zoom &amp; privacy</li>
              <li>app/library.tsx — Persistent Bookmarks &amp; History</li>
              <li>eas.json &amp; app.json — Android APK/AAB, iOS Info.plist, permissions, icon &amp; splash</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // sim://home (Start Page)
  return (
    <div className="min-h-full bg-[#07080c] text-zinc-100 px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl space-y-10">
        <div className="flex flex-col items-center text-center space-y-3">
          <button
            type="button"
            onClick={onFocusSearchBar}
            className={`w-16 h-16 rounded-2xl border flex items-center justify-center transition-transform active:scale-95 ${
              incognito
                ? 'bg-violet-500/15 border-violet-400/35 text-violet-300'
                : 'bg-sky-500/12 border-sky-400/30 text-sky-400'
            }`}
            aria-label="Focus browser search bar"
          >
            {incognito ? (
              <EyeOff className="w-7 h-7" />
            ) : (
              <Compass className="w-7 h-7" />
            )}
          </button>
          <button
            type="button"
            onClick={onFocusSearchBar}
            className="focus:outline-none group"
          >
            <h1 className="text-2xl font-display font-bold tracking-tight text-white group-hover:text-sky-300 transition-colors">
              {incognito ? 'Incognito Tab' : 'Search on mobile'}
            </h1>
          </button>
          <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
            {incognito
              ? 'Pages viewed in this tab are not recorded in your browsing history.'
              : 'iPhone Safari viewport · Native keyboard & gestures · Adaptive Liquid Glass'}
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-xs font-semibold text-zinc-400 px-1">
            Favorites
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {bookmarks.slice(0, 8).map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => onNavigate(bm.url)}
                className="flex flex-col items-center gap-1.5 px-1.5 py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] transition-colors min-h-[88px]"
              >
                <span className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center text-sky-400 shrink-0">
                  {bm.url === 'sim://lab' ? (
                    <FlaskConical className="w-5 h-5" />
                  ) : bm.url === 'sim://shop' ? (
                    <Aperture className="w-5 h-5" />
                  ) : bm.url === 'sim://notes' ? (
                    <FileText className="w-5 h-5" />
                  ) : (
                    <Globe className="w-5 h-5" />
                  )}
                </span>
                <span className="text-[11px] leading-tight font-medium text-zinc-200 line-clamp-2 w-full text-center">
                  {bm.title}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold text-zinc-400 px-1">
            Quick Destinations
          </h2>
          <div className="space-y-2">
            {[
              {
                url: 'sim://lab',
                title: 'Touch, Keyboard & Swipe Lab',
                sub: 'sim://lab · Native form inputs & horizontal swipe cards',
                icon: <FlaskConical className="w-4 h-4 text-sky-400" />,
              },
              {
                url: 'sim://shop',
                title: 'Titanium Studio',
                sub: 'sim://shop · Light-surface adaptive Liquid Glass showcase',
                icon: <Aperture className="w-4 h-4 text-amber-300" />,
              },
              {
                url: 'sim://notes',
                title: 'Liquid Notes',
                sub: 'sim://notes · Persistent mobile scratchpad',
                icon: <FileText className="w-4 h-4 text-emerald-400" />,
              },
              {
                url: 'sim://repo',
                title: 'Expo Project & Build Config',
                sub: 'sim://repo · React Native source, Android APK/AAB & iOS configs',
                icon: <Code2 className="w-4 h-4 text-violet-400" />,
              },
            ].map((dest) => (
              <button
                key={dest.url}
                type="button"
                onClick={() => onNavigate(dest.url)}
                className="w-full p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] flex items-center gap-3 text-left transition-colors min-h-[56px]"
              >
                <span className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
                  {dest.icon}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-white truncate">
                    {dest.title}
                  </span>
                  <span className="block text-xs text-zinc-400 truncate">
                    {dest.sub}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
