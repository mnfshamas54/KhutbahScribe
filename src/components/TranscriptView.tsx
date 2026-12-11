/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Copy, Check, Download, ArrowUp, Maximize2, Minimize2 } from 'lucide-react';
import { AppLanguage } from '../types';
import { translations } from '../locales/translations';

interface TranscriptViewProps {
  transcript: string;
  title: string;
  viewMode?: 'split' | 'transcript' | 'summary';
  onToggleFocus?: () => void;
  language: AppLanguage;
}

export const TranscriptView: React.FC<TranscriptViewProps> = ({
  transcript,
  title,
  viewMode = 'split',
  onToggleFocus,
  language,
}) => {
  const t = translations[language];
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const textContainerRef = useRef<HTMLDivElement | null>(null);

  // Desktop keyboard shortcut (Ctrl+K or / to search)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '/' && document.activeElement !== searchInputRef.current) {
        const target = e.target as HTMLElement;
        if (target && target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const stats = useMemo(() => {
    if (!transcript) return { words: 0, characters: 0, readMinutes: 0 };
    const words = transcript.trim().split(/\s+/).filter(Boolean).length;
    const characters = transcript.length;
    const readMinutes = Math.max(1, Math.ceil(words / 150));
    return { words, characters, readMinutes };
  }, [transcript]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcript);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy transcript', err);
    }
  };

  const handleDownload = () => {
    const element = document.createElement('a');
    const headerPrefix = language === 'en' ? 'Full Sermon Transcript (Verbatim):' : 'Transkrip Lengkap Khutbah (Verbatim):';
    const file = new Blob(
      [`# ${title}\n\n${headerPrefix}\n\n${transcript}`],
      { type: 'text/markdown;charset=utf-8' }
    );
    element.href = URL.createObjectURL(file);
    element.download = `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_transkrip.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const scrollToTop = () => {
    textContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Split into paragraphs
  const paragraphs = useMemo(() => {
    return transcript.split(/\n+/).filter(p => p.trim().length > 0);
  }, [transcript]);

  // Highlight matches
  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text;
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <mark key={i} className="bg-amber-200 dark:bg-amber-700/80 text-amber-950 dark:text-amber-100 font-medium px-0.5 rounded-xs">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  const matchCount = useMemo(() => {
    if (!searchQuery.trim()) return 0;
    try {
      const regex = new RegExp(searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      return (transcript.match(regex) || []).length;
    } catch {
      return 0;
    }
  }, [transcript, searchQuery]);

  const isFocusMode = viewMode === 'transcript';

  return (
    <div
      className={`bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 lg:p-7 shadow-xs flex flex-col transition-colors ${
        viewMode === 'split' ? 'lg:h-[calc(100vh-220px)] lg:min-h-[660px]' : 'min-h-[500px]'
      }`}
    >
      {/* Header with Unboxed Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200 dark:border-stone-800 shrink-0">
        <div>
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 mb-1">
            <span className="font-semibold text-emerald-900 dark:text-emerald-400">{t.transcriptHeaderBadge}</span>
            <span>·</span>
            <span className="font-mono tabular-nums">{stats.words} {t.wordsUnit}</span>
            <span>·</span>
            <span>{t.readTimeShort(stats.readMinutes)}</span>
            <span>·</span>
            <span className="font-mono">{t.paragraphsUnit(paragraphs.length)}</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 tracking-tight">
            {t.transcriptTitle}
          </h3>
        </div>

        {/* Action Buttons Toolbar on PC */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Font Size Selector */}
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-800 p-1 rounded-lg text-xs">
            <button
              onClick={() => setFontSize('sm')}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                fontSize === 'sm'
                  ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
              title={t.fontSmall}
            >
              A-
            </button>
            <button
              onClick={() => setFontSize('base')}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                fontSize === 'base'
                  ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
              title={t.fontNormal}
            >
              A
            </button>
            <button
              onClick={() => setFontSize('lg')}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                fontSize === 'lg'
                  ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
              title={t.fontLarge}
            >
              A+
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/80 dark:hover:bg-stone-700 rounded-lg transition-colors"
            title={language === 'id' ? 'Salin transkrip lengkap' : 'Copy full transcript'}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span className="text-emerald-800 dark:text-emerald-400">{t.copiedBtn}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{t.copyBtn}</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/80 dark:hover:bg-stone-700 rounded-lg transition-colors"
            title={language === 'id' ? 'Unduh berkas Markdown (.md)' : 'Download Markdown (.md)'}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.downloadBtn}</span>
          </button>

          {onToggleFocus && (
            <button
              onClick={onToggleFocus}
              className="hidden lg:inline-flex items-center p-1.5 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/80 dark:hover:bg-stone-700 rounded-lg transition-colors"
              title={isFocusMode ? (language === 'id' ? 'Kembali ke tampilan berdampingan' : 'Back to split view') : (language === 'id' ? 'Perluas tampilan penuh transkrip' : 'Expand full transcript')}
            >
              {isFocusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Search Toolbar with PC shortcut hints */}
      <div className="mt-3.5 mb-3 shrink-0">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 dark:text-stone-500" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-10 pr-28 py-2 text-xs sm:text-sm bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:border-emerald-700 dark:focus:border-emerald-500 transition-colors"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {searchQuery ? (
              <>
                <span className="text-xs font-mono text-emerald-800 dark:text-emerald-400 tabular-nums">
                  {t.searchResults(matchCount)}
                </span>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 text-sm"
                  title="Clear search"
                >
                  ×
                </button>
              </>
            ) : (
              <span className="hidden lg:inline-block text-[10px] font-mono text-stone-400 dark:text-stone-500 bg-stone-200/60 dark:bg-stone-700 px-1.5 py-0.5 rounded">
                Ctrl+K
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Transcript Text Paragraphs Container */}
      <div
        ref={textContainerRef}
        className={`flex-1 overflow-y-auto pr-2 sm:pr-3 space-y-4 text-stone-800 dark:text-stone-200 leading-relaxed font-sans ${
          fontSize === 'sm' ? 'text-xs sm:text-sm' : fontSize === 'lg' ? 'text-base sm:text-lg leading-loose' : 'text-sm sm:text-base'
        } ${isFocusMode ? 'max-w-4xl mx-auto py-4' : ''}`}
      >
        {paragraphs.map((p, idx) => (
          <div key={idx} className="relative group flex items-start gap-3">
            <span className="hidden sm:inline-block text-[11px] font-mono text-stone-400 dark:text-stone-500 select-none w-6 shrink-0 pt-0.5 opacity-40 group-hover:opacity-100 transition-opacity">
              {idx + 1}
            </span>
            <p className="flex-1 tracking-normal font-sans text-stone-800 dark:text-stone-200">
              {highlightText(p, searchQuery)}
            </p>
          </div>
        ))}
      </div>

      {/* Footer helper for PC */}
      <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs text-stone-400 dark:text-stone-500 shrink-0">
        <span className="text-[11px]">
          {t.transcribeCredit} <span className="text-stone-600 dark:text-stone-300 font-medium">Gemini 3.5 Transcribe</span>
        </span>
        <button
          onClick={scrollToTop}
          className="inline-flex items-center gap-1 text-[11px] text-stone-500 dark:text-stone-400 hover:text-emerald-900 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowUp className="w-3 h-3" />
          <span>{t.scrollToTop}</span>
        </button>
      </div>
    </div>
  );
};
