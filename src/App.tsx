/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { AudioPlayer } from './components/AudioPlayer';
import { AudioUploader } from './components/AudioUploader';
import { TranscriptView } from './components/TranscriptView';
import { SummaryViews } from './components/SummaryViews';
import { HistoryDrawer } from './components/HistoryDrawer';
import { initialKhutbahSeed } from './data/seedData';
import { KhutbahRecord, AppLanguage } from './types';
import { translations } from './locales/translations';
import {
  Sparkles,
  Calendar,
  RefreshCw,
  AlertCircle,
  Lightbulb,
  CheckCircle2,
  Columns2,
  FileText,
  Layers,
  Clock,
  BookOpen,
  ListChecks,
} from 'lucide-react';

const STORAGE_KEY = 'khutbah_scribe_records_v1';
const THEME_KEY = 'khutbah_scribe_theme';
const LANG_KEY = 'khutbah_scribe_lang';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
      }
      if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch (e) {}
    return 'light';
  });

  const [language, setLanguage] = useState<AppLanguage>(() => {
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === 'id' || savedLang === 'en') {
        return savedLang;
      }
    } catch (e) {}
    return 'id';
  });

  const [history, setHistory] = useState<KhutbahRecord[]>([]);
  const [currentRecord, setCurrentRecord] = useState<KhutbahRecord>(initialKhutbahSeed);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressStep, setProgressStep] = useState<string>('');
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [showUploader, setShowUploader] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'transcript' | 'summary'>('split');

  const uploaderRef = useRef<HTMLDivElement | null>(null);
  const t = translations[language];

  // Apply dark mode class to html element
  useEffect(() => {
    try {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
  }, [theme]);

  // Persist language
  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, language);
    } catch (e) {}
  }, [language]);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleLanguage = () => {
    setLanguage(prev => (prev === 'id' ? 'en' : 'id'));
  };

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHistory(parsed);
          setCurrentRecord(parsed[0]);
          return;
        }
      }
    } catch (e) {
      console.error('Error loading history from localStorage', e);
    }
    // Default to seed if empty
    setHistory([initialKhutbahSeed]);
  }, []);

  // Save history to localStorage
  const saveToHistory = (newRecord: KhutbahRecord) => {
    setHistory(prev => {
      const filtered = prev.filter(r => r.id !== newRecord.id);
      const updated = [newRecord, ...filtered].slice(0, 20); // Keep last 20
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not persist to localStorage:', e);
      }
      return updated;
    });
  };

  const handleSelectRecord = (record: KhutbahRecord) => {
    setCurrentRecord(record);
    setShowUploader(false);
  };

  const handleDeleteRecord = (id: string) => {
    setHistory(prev => {
      const updated = prev.filter(r => r.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {}
      if (currentRecord.id === id) {
        if (updated.length > 0) {
          setCurrentRecord(updated[0]);
        } else {
          setCurrentRecord(initialKhutbahSeed);
        }
      }
      return updated;
    });
  };

  const handleClearAllHistory = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    setHistory([]);
    setCurrentRecord(initialKhutbahSeed);
  };

  // Helper for safe API call parsing
  const safeApiPost = async (url: string, payload: any, defaultErrorMsg: string) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || defaultErrorMsg);
      }
      return data;
    } else {
      // Non-JSON response (e.g. HTML from Nginx, Cloud Run gateway timeout, etc.)
      const rawText = await res.text();
      if (res.status === 413 || rawText.includes('413 Request Entity Too Large')) {
        throw new Error(
          language === 'en'
            ? 'Audio file is too large (exceeds 50MB limit). Please upload an audio file under 50MB or compress it first.'
            : 'Ukuran berkas audio terlalu besar (melebihi batas 50MB). Harap unggah audio di bawah 50MB atau kompres berkas terlebih dahulu.'
        );
      }
      if (res.status === 504 || rawText.includes('504 Gateway') || rawText.includes('warmup')) {
        throw new Error(
          language === 'en'
            ? 'Transcription processing took longer than the gateway timeout. Try using an audio file under 45 minutes or compressed MP3 format.'
            : 'Proses transkripsi memakan waktu lebih lama dari batas waktu gateway. Disarankan menggunakan audio khutbah berdurasi 1-45 menit atau format MP3 yang terkompresi.'
        );
      }
      if (res.status === 404) {
        throw new Error(
          language === 'en'
            ? 'Transcription service endpoint not found. Please refresh the page.'
            : 'Layanan endpoint transkripsi tidak ditemukan. Harap segarkan halaman.'
        );
      }
      throw new Error(
        `${defaultErrorMsg} (Status: ${res.status}).`
      );
    }
  };

  // Main flow: Process audio with Gemini 3.5 Transcribe & Gemini 3.1 Flash
  const handleProcessAudio = async ({
    audioBase64,
    mimeType,
    fileName,
    fileSize,
    audioBlobUrl,
  }: {
    audioBase64: string;
    mimeType: string;
    fileName: string;
    fileSize: string;
    audioBlobUrl: string;
  }) => {
    try {
      setIsProcessing(true);
      setApiError(null);
      setProgressStep(
        language === 'en'
          ? 'Sending audio to Gemini 3.5 Transcribe model...'
          : 'Mengirim berkas audio ke model Gemini 3.5 Transcribe...'
      );

      // Step 1: Transcribe via server API
      const transcribeData = await safeApiPost(
        '/api/khutbah/transcribe',
        {
          audioBase64,
          mimeType,
          title: fileName.replace(/\.[^/.]+$/, ''),
        },
        language === 'en'
          ? 'Failed to transcribe sermon audio through AI model.'
          : 'Gagal mentranskripsikan rekaman khutbah melalui model AI.'
      );

      const transcript = transcribeData.transcript;

      // Step 2: Summarize via server API with language requested
      setProgressStep(
        language === 'en'
          ? 'Analyzing transcript & compiling 3 summary variations in English...'
          : 'Menganalisis teks transkrip & menyusun 3 variasi ringkasan...'
      );

      const summarizeData = await safeApiPost(
        '/api/khutbah/summarize',
        {
          transcript,
          title: fileName.replace(/\.[^/.]+$/, ''),
          language,
        },
        language === 'en'
          ? 'Failed to generate automated sermon summaries.'
          : 'Gagal menghasilkan variasi ringkasan otomatis.'
      );

      const summaries = summarizeData.summaries;

      // Create formatted date string
      const dateLocale = language === 'en' ? 'en-US' : 'id-ID';
      const todayStr = new Intl.DateTimeFormat(dateLocale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date());

      const newRecord: KhutbahRecord = {
        id: `khutbah-${Date.now()}`,
        title: summaries.structured.temaUtama || fileName.replace(/\.[^/.]+$/, ''),
        date: todayStr,
        fileName,
        fileSize,
        audioBlobUrl,
        transcript,
        summaries,
        createdAt: Date.now(),
        language,
      };

      setCurrentRecord(newRecord);
      saveToHistory(newRecord);
      setShowUploader(false);
      setProgressStep('');
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || (language === 'en' ? 'A system error occurred while processing audio.' : 'Terjadi kesalahan sistem saat memproses rekaman.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUploadClick = () => {
    setShowUploader(true);
    setTimeout(() => {
      uploaderRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // Compute stats for desktop metrics strip
  const wordCount = currentRecord?.transcript
    ? currentRecord.transcript.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const readMins = Math.max(1, Math.ceil(wordCount / 150));
  const dalilCount =
    (currentRecord?.summaries?.structured?.dalilRujukan?.length || 0) +
    (currentRecord?.summaries?.eksekutif?.kompilasiDalilUtama?.length || 0);
  const amalanCount =
    currentRecord?.summaries?.refleksi?.amalanPraktisSepekan?.length || 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] dark:bg-stone-950 text-stone-900 dark:text-stone-100 transition-colors">
      {/* Top Bar Navigation with Dark Mode & Language Switcher */}
      <Navbar
        onUploadClick={handleUploadClick}
        onHistoryClick={() => setIsHistoryOpen(true)}
        historyCount={history.length}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        language={language}
        onToggleLanguage={handleToggleLanguage}
      />

      {/* Main Container with generous PC Desktop Width (1440px) */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6 lg:space-y-7">
        {/* Compact Hero Section on PC */}
        <div className="text-center max-w-4xl mx-auto pt-1 pb-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-900 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/80 px-3 py-1 rounded-full mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>{t.heroBadge}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-emerald-950 dark:text-emerald-200 tracking-tight leading-tight">
            {t.heroTitle}
          </h1>
          <p className="mt-2 text-xs sm:text-sm lg:text-base text-stone-600 dark:text-stone-400 max-w-2xl mx-auto leading-relaxed">
            {t.heroSubtitle}
          </p>

          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={handleUploadClick}
              className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-900 dark:bg-emerald-700 hover:bg-emerald-800 dark:hover:bg-emerald-600 rounded-xl transition-all shadow-xs active:scale-98"
            >
              {t.heroUploadBtn}
            </button>
            <button
              onClick={() => setIsHistoryOpen(true)}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 rounded-xl transition-all shadow-2xs"
            >
              {t.heroHistoryBtn} ({history.length})
            </button>
          </div>
        </div>

        {/* Audio Uploader Section with 50MB support & Dark mode */}
        {(showUploader || isProcessing) && (
          <div ref={uploaderRef} className="scroll-mt-20">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-400 uppercase tracking-wider">
                {t.uploaderSectionTitle}
              </span>
              {!isProcessing && (
                <button
                  onClick={() => setShowUploader(false)}
                  className="text-xs font-semibold text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
                >
                  {t.closeUploader}
                </button>
              )}
            </div>
            <AudioUploader
              onProcessAudio={handleProcessAudio}
              isProcessing={isProcessing}
              progressStep={progressStep}
              language={language}
            />
          </div>
        )}

        {/* Global Error Banner with Actionable Solutions */}
        {apiError && (
          <div className="bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/90 dark:border-rose-900 rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-rose-200/80 dark:border-rose-900/60">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-rose-950 dark:text-rose-200">
                    {t.errorTitle}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-rose-900 dark:text-rose-300 leading-relaxed font-mono">
                    {apiError}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setApiError(null)}
                className="text-rose-500 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-200 text-xs font-semibold px-2.5 py-1 rounded-md hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors shrink-0"
              >
                {t.errorClose}
              </button>
            </div>

            {/* Tips Solusi Perbaikan */}
            <div className="mt-4 pt-1">
              <div className="flex items-center gap-2 mb-2.5 text-xs font-bold text-stone-900 dark:text-stone-200 uppercase tracking-wide">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{t.tipsSolutionTitle}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-stone-700 dark:text-stone-300">
                <div className="p-3 bg-white/80 dark:bg-stone-900/90 border border-rose-200/60 dark:border-rose-900/60 rounded-xl">
                  <div className="flex items-center gap-1.5 font-bold text-stone-900 dark:text-stone-100 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{t.sol1Title}</span>
                  </div>
                  <p className="text-stone-600 dark:text-stone-400 leading-relaxed text-[11px]">
                    {t.sol1Desc}
                  </p>
                </div>

                <div className="p-3 bg-white/80 dark:bg-stone-900/90 border border-rose-200/60 dark:border-rose-900/60 rounded-xl">
                  <div className="flex items-center gap-1.5 font-bold text-stone-900 dark:text-stone-100 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{t.sol2Title}</span>
                  </div>
                  <p className="text-stone-600 dark:text-stone-400 leading-relaxed text-[11px]">
                    {t.sol2Desc}
                  </p>
                </div>

                <div className="p-3 bg-white/80 dark:bg-stone-900/90 border border-rose-200/60 dark:border-rose-900/60 rounded-xl">
                  <div className="flex items-center gap-1.5 font-bold text-stone-900 dark:text-stone-100 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{t.sol3Title}</span>
                  </div>
                  <p className="text-stone-600 dark:text-stone-400 leading-relaxed text-[11px]">
                    {t.sol3Desc}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex items-center gap-2">
                <button
                  onClick={() => {
                    setApiError(null);
                    handleUploadClick();
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-900 dark:bg-emerald-700 hover:bg-emerald-800 dark:hover:bg-emerald-600 rounded-lg transition-colors"
                >
                  {t.openUploadAreaBtn}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active Session Overview Card */}
        {currentRecord && (
          <section className="space-y-5">
            {/* Session Header Card & Embedded Audio Player */}
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 lg:p-7 shadow-xs transition-colors">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-100 dark:border-stone-800">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 mb-1.5">
                    <span className="font-semibold text-emerald-900 dark:text-emerald-400">{t.activeBadge}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500" />
                      {currentRecord.date}
                    </span>
                    {currentRecord.fileName && (
                      <>
                        <span>·</span>
                        <span className="font-mono truncate max-w-xs text-stone-600 dark:text-stone-400">
                          {currentRecord.fileName}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight leading-snug">
                    {currentRecord.title}
                  </h2>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    onClick={handleUploadClick}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/60 rounded-xl transition-colors border border-emerald-200/90 dark:border-emerald-800 shadow-2xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t.changeKhutbahBtn}</span>
                  </button>
                </div>
              </div>

              {/* 4-Item Desktop Metric Strip on PC */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4">
                <div className="p-3 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200/80 dark:border-stone-800 rounded-xl flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100/90 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400 block">{t.readTimeLabel}</span>
                    <span className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 font-mono tabular-nums">
                      {t.readTimeValue(readMins)}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200/80 dark:border-stone-800 rounded-xl flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100/90 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400 block">{t.verbatimLabel}</span>
                    <span className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 font-mono tabular-nums">
                      {t.verbatimValue(wordCount)}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200/80 dark:border-stone-800 rounded-xl flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100/90 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400 block">{t.dalilLabel}</span>
                    <span className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
                      {t.dalilValue(dalilCount)}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200/80 dark:border-stone-800 rounded-xl flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100/90 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <ListChecks className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400 block">{t.amalanLabel}</span>
                    <span className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
                      {t.amalanValue(amalanCount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Audio Player if audio URL exists */}
              {currentRecord.audioBlobUrl && (
                <div className="mt-4 pt-4 border-t border-stone-100 dark:border-stone-800">
                  <AudioPlayer
                    audioUrl={currentRecord.audioBlobUrl}
                    title={currentRecord.title}
                    language={language}
                  />
                </div>
              )}
            </div>

            {/* PC Desktop Layout Toolbar: View Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
                <span className="font-bold text-stone-900 dark:text-stone-100">{t.layoutLabel}</span>
                <span>
                  {viewMode === 'split' && t.layoutSplit}
                  {viewMode === 'transcript' && t.layoutTranscript}
                  {viewMode === 'summary' && t.layoutSummary}
                </span>
              </div>

              {/* Segmented Mode Switcher on Desktop PC */}
              <div className="hidden lg:flex items-center gap-1 bg-stone-200/70 dark:bg-stone-800 p-1 rounded-xl text-xs font-semibold">
                <button
                  onClick={() => setViewMode('split')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                    viewMode === 'split'
                      ? 'bg-white dark:bg-stone-700 text-emerald-950 dark:text-emerald-300 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                  title={t.layoutSplit}
                >
                  <Columns2 className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />
                  <span>{t.btnSplit}</span>
                </button>
                <button
                  onClick={() => setViewMode('transcript')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                    viewMode === 'transcript'
                      ? 'bg-white dark:bg-stone-700 text-emerald-950 dark:text-emerald-300 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                  title={t.layoutTranscript}
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />
                  <span>{t.btnTranscriptFocus}</span>
                </button>
                <button
                  onClick={() => setViewMode('summary')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                    viewMode === 'summary'
                      ? 'bg-white dark:bg-stone-700 text-emerald-950 dark:text-emerald-300 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                  title={t.layoutSummary}
                >
                  <Layers className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />
                  <span>{t.btnSummaryFocus}</span>
                </button>
              </div>
            </div>

            {/* Split / 2-Section Content: Transkrip & 3 Variasi Ringkasan */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Full Verbatim Transcript */}
              {(viewMode === 'split' || viewMode === 'transcript') && (
                <div
                  id="transkrip-section"
                  className={`w-full transition-all ${
                    viewMode === 'transcript'
                      ? 'lg:col-span-12'
                      : 'lg:col-span-6 xl:col-span-6'
                  }`}
                >
                  <TranscriptView
                    transcript={currentRecord.transcript}
                    title={currentRecord.title}
                    viewMode={viewMode}
                    onToggleFocus={() =>
                      setViewMode(prev => (prev === 'transcript' ? 'split' : 'transcript'))
                    }
                    language={language}
                  />
                </div>
              )}

              {/* Right Column: 3-Option Automatic Summaries */}
              {(viewMode === 'split' || viewMode === 'summary') && (
                <div
                  className={`w-full transition-all ${
                    viewMode === 'summary'
                      ? 'lg:col-span-12'
                      : 'lg:col-span-6 xl:col-span-6'
                  }`}
                >
                  <SummaryViews
                    summaries={currentRecord.summaries}
                    title={currentRecord.title}
                    viewMode={viewMode}
                    onToggleFocus={() =>
                      setViewMode(prev => (prev === 'summary' ? 'split' : 'summary'))
                    }
                    language={language}
                  />
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* History Drawer Modal */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onSelectRecord={handleSelectRecord}
        onDeleteRecord={handleDeleteRecord}
        onClearAll={handleClearAllHistory}
        language={language}
      />

      {/* Footer with synchronized wide container */}
      <footer className="mt-16 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950 py-8 text-center text-xs text-stone-500 dark:text-stone-400 transition-colors">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-medium text-stone-700 dark:text-stone-300">
            <BookOpen className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
            <span>{t.footerRights} &copy; {new Date().getFullYear()}</span>
          </div>
          <p className="text-stone-500 dark:text-stone-400">
            {t.footerPoweredBy}
          </p>
        </div>
      </footer>
    </div>
  );
}
