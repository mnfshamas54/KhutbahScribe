/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, History, Upload, Sun, Moon, Globe } from 'lucide-react';
import { AppLanguage } from '../types';
import { translations } from '../locales/translations';

interface NavbarProps {
  onUploadClick: () => void;
  onHistoryClick: () => void;
  historyCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  language: AppLanguage;
  onToggleLanguage: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onUploadClick,
  onHistoryClick,
  historyCount,
  theme,
  onToggleTheme,
  language,
  onToggleLanguage,
}) => {
  const t = translations[language];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/90 dark:bg-stone-950/90 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-900 dark:bg-emerald-600 text-emerald-100 flex items-center justify-center shadow-xs">
            <BookOpen className="w-5 h-5 text-emerald-300 dark:text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-emerald-950 dark:text-emerald-400 font-sans">
              KhutbahScribe
            </span>
          </div>
        </div>

        {/* Clean Nav Links (Desktop) */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium text-stone-600 dark:text-stone-300">
          <a
            href="#transkrip-section"
            className="hover:text-emerald-900 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navTranscript}
          </a>
          <a
            href="#ringkasan-section"
            className="hover:text-emerald-900 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navStructure}
          </a>
          <a
            href="#ringkasan-section"
            className="hover:text-emerald-900 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navReflection}
          </a>
          <a
            href="#ringkasan-section"
            className="hover:text-emerald-900 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navExecutive}
          </a>
          <button
            onClick={onHistoryClick}
            className="text-stone-600 dark:text-stone-300 hover:text-emerald-900 dark:hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <History className="w-4 h-4" />
            <span>{t.navHistory}</span>
            {historyCount > 0 && (
              <span className="text-xs font-mono text-emerald-800 dark:text-emerald-400 font-semibold">
                ({historyCount})
              </span>
            )}
          </button>
        </nav>

        {/* Action Controls: Language Toggle, Dark Mode Toggle, Upload Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Language Switcher Button (ID / EN) */}
          <button
            onClick={onToggleLanguage}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:border-emerald-500 dark:hover:border-emerald-600 hover:text-emerald-900 dark:hover:text-emerald-400 transition-colors shadow-2xs"
            title={language === 'id' ? 'Switch language to English' : 'Ganti bahasa ke Bahasa Indonesia'}
            aria-label="Toggle language"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span className="uppercase font-mono tracking-wider">{language === 'id' ? 'ID' : 'EN'}</span>
            <span className="text-[10px] text-stone-400 hidden sm:inline">
              ({language === 'id' ? 'Indonesia' : 'English'})
            </span>
          </button>

          {/* Dark Mode Toggle Button */}
          <button
            onClick={onToggleTheme}
            className="p-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 hover:text-emerald-900 dark:hover:text-emerald-400 hover:border-emerald-500 dark:hover:border-emerald-600 transition-colors shadow-2xs"
            title={theme === 'dark' ? t.themeLight : t.themeDark}
            aria-label="Toggle dark mode"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 hover:rotate-45 transition-transform" />
            ) : (
              <Moon className="w-4 h-4 text-stone-700 hover:-rotate-12 transition-transform" />
            )}
          </button>

          {/* History Button on Mobile / Tablet */}
          <button
            onClick={onHistoryClick}
            className="lg:hidden p-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 hover:text-emerald-900 dark:hover:text-emerald-400 transition-colors"
            title={t.navHistory}
          >
            <History className="w-4 h-4" />
          </button>

          {/* Primary Action Button */}
          <button
            onClick={onUploadClick}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-50 bg-emerald-900 dark:bg-emerald-700 rounded-lg hover:bg-emerald-800 dark:hover:bg-emerald-600 active:scale-98 transition-all shadow-xs whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4 text-emerald-300 dark:text-emerald-200" />
            <span className="hidden sm:inline">{t.navUploadBtn}</span>
            <span className="sm:hidden">{language === 'id' ? 'Unggah' : 'Upload'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
