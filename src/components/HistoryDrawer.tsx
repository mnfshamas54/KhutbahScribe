/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { KhutbahRecord, AppLanguage } from '../types';
import { translations } from '../locales/translations';
import { X, Trash2, Calendar, FileText, ArrowRight } from 'lucide-react';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: KhutbahRecord[];
  onSelectRecord: (record: KhutbahRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  language: AppLanguage;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  history,
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
  language,
}) => {
  const t = translations[language];
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 dark:bg-black/60 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-[#FAF7F2] dark:bg-stone-950 h-full shadow-2xl flex flex-col border-l border-stone-200 dark:border-stone-800 transition-colors">
        {/* Header */}
        <div className="px-6 py-5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-white dark:bg-stone-900">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
              {t.historyTitle}
            </h3>
            <span className="text-xs font-mono text-emerald-800 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded-full font-semibold">
              {history.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <div className="text-center py-16 px-4">
              <FileText className="w-10 h-10 text-stone-300 dark:text-stone-600 mx-auto mb-3" />
              <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                {t.historyEmptyTitle}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-xs mx-auto">
                {t.historyEmptyDesc}
              </p>
            </div>
          ) : (
            history.map((record) => (
              <div
                key={record.id}
                onClick={() => {
                  onSelectRecord(record);
                  onClose();
                }}
                className="p-4 bg-white dark:bg-stone-900 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 border border-stone-200 dark:border-stone-800 hover:border-emerald-300 dark:hover:border-emerald-700 rounded-xl transition-all cursor-pointer group shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100 group-hover:text-emerald-950 dark:group-hover:text-emerald-300 line-clamp-1">
                    {record.title}
                  </h4>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRecord(record.id);
                    }}
                    className="text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                    title={t.deleteRecordTooltip}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 mt-1.5 leading-relaxed">
                  {record.transcript}
                </p>

                <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-[11px] text-stone-400 dark:text-stone-500">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 text-stone-400 dark:text-stone-500" />
                    <span>{record.date}</span>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-800 dark:text-emerald-400 font-semibold group-hover:translate-x-0.5 transition-transform">
                    <span>{t.openHistoryRecord}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {history.length > 0 && (
          <div className="p-4 bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs">
            <span className="text-stone-500 dark:text-stone-400">
              {t.historyStoredInBrowser}
            </span>
            <button
              onClick={onClearAll}
              className="text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 font-medium px-2 py-1 rounded transition-colors"
            >
              {t.clearAllHistory}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
