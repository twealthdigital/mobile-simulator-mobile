import React, { useEffect, useState } from 'react';
import { Clock, Star, Trash2, X } from 'lucide-react';
import { BookmarkItem, HistoryItem } from '../core/browserTypes';

interface LibraryModalProps {
  open: boolean;
  initialTab: 'bookmarks' | 'history';
  bookmarks: BookmarkItem[];
  history: HistoryItem[];
  onClose: () => void;
  onNavigate: (url: string) => void;
  onRemoveBookmark: (id: string) => void;
  onClearHistory: () => void;
}

export function LibraryModal({
  open,
  initialTab,
  bookmarks,
  history,
  onClose,
  onNavigate,
  onRemoveBookmark,
  onClearHistory,
}: LibraryModalProps) {
  const [segment, setSegment] = useState<'bookmarks' | 'history'>(initialTab);

  useEffect(() => {
    if (open) setSegment(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const items = segment === 'bookmarks' ? bookmarks : history;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Bookmarks and History"
    >
      <div
        className="w-full max-w-lg h-[82vh] sm:h-[75vh] rounded-t-3xl sm:rounded-3xl bg-[#0e1016] border border-white/12 shadow-2xl flex flex-col text-zinc-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.06]">
            <button
              type="button"
              onClick={() => setSegment('bookmarks')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                segment === 'bookmarks'
                  ? 'bg-sky-500 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Bookmarks
            </button>
            <button
              type="button"
              onClick={() => setSegment('history')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                segment === 'history'
                  ? 'bg-sky-500 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              History
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Library"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 ios-scroll-hide">
          {items.length === 0 ? (
            <p className="text-center text-sm text-zinc-500 py-16">
              {segment === 'bookmarks'
                ? 'No bookmarks saved yet.'
                : 'No browsing history recorded yet.'}
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[#141720] border border-white/10"
              >
                <span className="w-9 h-9 rounded-xl bg-sky-500/15 flex items-center justify-center shrink-0">
                  {segment === 'bookmarks' ? (
                    <Star className="w-4 h-4 text-sky-400" />
                  ) : (
                    <Clock className="w-4 h-4 text-sky-400" />
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate(item.url);
                    onClose();
                  }}
                  className="flex-1 min-w-0 text-left"
                >
                  <p className="text-sm font-semibold text-white truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-zinc-400 truncate font-mono-tabular">
                    {item.url}
                  </p>
                </button>
                {segment === 'bookmarks' && (
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="p-2 rounded-full text-zinc-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {segment === 'history' && history.length > 0 && (
          <div className="p-3.5 border-t border-white/10">
            <button
              type="button"
              onClick={onClearHistory}
              className="w-full h-11 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-sm font-semibold transition-colors"
            >
              Clear History
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
