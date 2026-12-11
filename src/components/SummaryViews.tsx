/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  KhutbahSummaries,
  AppLanguage,
} from '../types';
import { translations } from '../locales/translations';
import {
  ListOrdered,
  HeartHandshake,
  Compass,
  Check,
  Download,
  Share2,
  CheckSquare,
  Square,
  Sparkles,
  Quote,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface SummaryViewsProps {
  summaries: KhutbahSummaries;
  title: string;
  viewMode?: 'split' | 'transcript' | 'summary';
  onToggleFocus?: () => void;
  language: AppLanguage;
}

export const SummaryViews: React.FC<SummaryViewsProps> = ({
  summaries,
  title,
  viewMode = 'split',
  onToggleFocus,
  language,
}) => {
  const t = translations[language];
  const [activeTab, setActiveTab] = useState<'structured' | 'refleksi' | 'eksekutif'>('structured');
  const [copied, setCopied] = useState<boolean>(false);
  const [checkedAmalan, setCheckedAmalan] = useState<Record<number, boolean>>({});

  const toggleAmalan = (idx: number) => {
    setCheckedAmalan(prev => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const handleCopyCurrentSummary = async () => {
    let copyText = '';

    if (activeTab === 'structured') {
      const s = summaries.structured;
      copyText = `*${title.toUpperCase()}*\n_${t.tabStructured}_\n\n` +
        `📌 *${t.mainThemeBanner}:* ${s.temaUtama}\n\n` +
        `📖 *${t.secMuqaddimah}:*\n${s.muqaddimah}\n\n` +
        `🌱 *${t.secWasiat}:*\n${s.wasiatTaqwa}\n\n` +
        `📝 *${t.secPembahasan}:*\n${s.pembahasanInti.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n` +
        `📜 *${t.secDalil}:*\n${s.dalilRujukan.map(d => `• ${d.ayatAtauHadis}: "${d.kutipanArabAtauLatin}"\n  ${language === 'en' ? 'Translation:' : 'Artinya:'} ${d.terjemahan}\n  ${language === 'en' ? 'Context:' : 'Hikmah:'} ${d.konteksKhutbah}`).join('\n\n')}\n\n` +
        `🤲 *${t.secKhutbah2}:*\n${s.khutbahKeduaDanDoa}`;
    } else if (activeTab === 'refleksi') {
      const r = summaries.refleksi;
      copyText = `*${title.toUpperCase()}*\n_${t.tabReflection}_\n\n` +
        `💡 *${t.pesanHatiTitle}:*\n${r.pesanHati}\n\n` +
        `🪞 *${t.muhasabahTitle}:*\n${r.pertanyaanMuhasabah.map((q, i) => `${i + 1}. ${q}`).join('\n')}\n\n` +
        `✅ *${t.amalanTitle}:*\n${r.amalanPraktisSepekan.map((a, i) => `[${a.kategori}] ${a.amalan}: ${a.keterangan}`).join('\n')}\n\n` +
        `✨ *${t.mutiaraHikmahTitle}:*\n"${r.mutiaraHikmah}"`;
    } else {
      const e = summaries.eksekutif;
      copyText = `*${title.toUpperCase()}*\n_${t.tabExecutive}_\n\n` +
        `🎯 *${t.pesanSentralTitle}:* ${e.pesanSentral}\n\n` +
        `⚡ *${t.quickSummaryTitle}:*\n${e.ringkasanCepat}\n\n` +
        `🔑 *${t.keyPointsTitle}:*\n${e.poinKunci.map(p => `• ${p}`).join('\n')}\n\n` +
        `📜 *${t.dalilKompilasiTitle}:*\n${e.kompilasiDalilUtama.map(d => `• ${d.ayatAtauHadis} - ${d.terjemahan}`).join('\n')}\n\n` +
        `🚀 *${t.rekomendasiTitle}:*\n${e.rekomendasiTindakLanjut}`;
    }

    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy summary text', err);
    }
  };

  const handleDownloadMarkdown = () => {
    let content = `# ${title}\n\n`;

    if (activeTab === 'structured') {
      const s = summaries.structured;
      content += `## ${t.tabStructured}\n\n` +
        `**${t.mainThemeBanner}:** ${s.temaUtama}\n\n` +
        `### ${t.secMuqaddimah}\n${s.muqaddimah}\n\n` +
        `### ${t.secWasiat}\n${s.wasiatTaqwa}\n\n` +
        `### ${t.secPembahasan}\n${s.pembahasanInti.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n` +
        `### ${t.secDalil}\n${s.dalilRujukan.map(d => `#### ${d.ayatAtauHadis}\n> ${d.kutipanArabAtauLatin}\n\n*${language === 'en' ? 'Translation' : 'Terjemahan'}:* ${d.terjemahan}\n\n*${language === 'en' ? 'Context' : 'Konteks'}:* ${d.konteksKhutbah}`).join('\n\n')}\n\n` +
        `### ${t.secKhutbah2}\n${s.khutbahKeduaDanDoa}\n`;
    } else if (activeTab === 'refleksi') {
      const r = summaries.refleksi;
      content += `## ${t.tabReflection}\n\n` +
        `### ${t.pesanHatiTitle}\n${r.pesanHati}\n\n` +
        `### ${t.muhasabahTitle}\n${r.pertanyaanMuhasabah.map((q, i) => `- ${q}`).join('\n')}\n\n` +
        `### ${t.amalanTitle}\n${r.amalanPraktisSepekan.map(a => `- **[${a.kategori}] ${a.amalan}:** ${a.keterangan}`).join('\n')}\n\n` +
        `### ${t.mutiaraHikmahTitle}\n> "${r.mutiaraHikmah}"\n`;
    } else {
      const e = summaries.eksekutif;
      content += `## ${t.tabExecutive}\n\n` +
        `**${t.pesanSentralTitle}:** ${e.pesanSentral}\n\n` +
        `### ${t.quickSummaryTitle}\n${e.ringkasanCepat}\n\n` +
        `### ${t.keyPointsTitle}\n${e.poinKunci.map(p => `- ${p}`).join('\n')}\n\n` +
        `### ${t.dalilKompilasiTitle}\n${e.kompilasiDalilUtama.map(d => `- **${d.ayatAtauHadis}**: "${d.kutipanArabAtauLatin}" (${d.terjemahan})`).join('\n')}\n\n` +
        `### ${t.rekomendasiTitle}\n${e.rekomendasiTindakLanjut}\n`;
    }

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_ringkasan_${activeTab}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isFocusMode = viewMode === 'summary';

  return (
    <div
      id="ringkasan-section"
      className={`bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 lg:p-7 shadow-xs flex flex-col transition-colors ${
        viewMode === 'split' ? 'lg:h-[calc(100vh-220px)] lg:min-h-[660px]' : 'min-h-[500px]'
      }`}
    >
      {/* Header & Segmented Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-stone-200 dark:border-stone-800 shrink-0">
        <div>
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 mb-1">
            <span className="font-semibold text-emerald-900 dark:text-emerald-400">{t.summaryHeaderBadge}</span>
            <span>·</span>
            <span>{t.summarySubtitle}</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 tracking-tight">
            {t.summaryMainTitle}
          </h3>
        </div>

        {/* 3-Option Interactive Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl overflow-x-auto">
          <button
            onClick={() => setActiveTab('structured')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'structured'
                ? 'bg-white dark:bg-stone-700 text-emerald-950 dark:text-emerald-300 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />
            <span>{t.tabStructured}</span>
          </button>

          <button
            onClick={() => setActiveTab('refleksi')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'refleksi'
                ? 'bg-white dark:bg-stone-700 text-emerald-950 dark:text-emerald-300 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />
            <span>{t.tabReflection}</span>
          </button>

          <button
            onClick={() => setActiveTab('eksekutif')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'eksekutif'
                ? 'bg-white dark:bg-stone-700 text-emerald-950 dark:text-emerald-300 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />
            <span>{t.tabExecutive}</span>
          </button>
        </div>
      </div>

      {/* Action Toolbar for Current Tab */}
      <div className="flex items-center justify-between py-2.5 my-1 text-xs text-stone-500 dark:text-stone-400 border-b border-stone-100 dark:border-stone-800 shrink-0">
        <span className="font-medium text-stone-600 dark:text-stone-300 truncate max-w-xs sm:max-w-md">
          {activeTab === 'structured' && t.tabDescStructured}
          {activeTab === 'refleksi' && t.tabDescReflection}
          {activeTab === 'eksekutif' && t.tabDescExecutive}
        </span>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={handleCopyCurrentSummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/80 dark:hover:bg-stone-700 rounded-lg transition-colors text-xs"
            title={t.copySummaryTooltip}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span className="text-emerald-800 dark:text-emerald-400 font-semibold">{t.copiedBtn}</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>{t.copyBtn}</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-stone-700 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/80 dark:hover:bg-stone-700 rounded-lg transition-colors text-xs"
            title={t.downloadMdTooltip}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh MD</span>
          </button>

          {onToggleFocus && (
            <button
              onClick={onToggleFocus}
              className="hidden lg:inline-flex items-center p-1.5 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/80 dark:hover:bg-stone-700 rounded-lg transition-colors"
              title={isFocusMode ? (language === 'id' ? 'Kembali ke tampilan berdampingan' : 'Back to split view') : (language === 'id' ? 'Perluas tampilan penuh ringkasan' : 'Expand full summary')}
            >
              {isFocusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Summary Body on PC */}
      <div className="flex-1 overflow-y-auto pr-1 sm:pr-2 pt-2 space-y-6">
        {/* Content for TAB 1: STRUKTUR KHUTBAH BERURUTAN */}
        {activeTab === 'structured' && (
          <div className={`space-y-6 ${isFocusMode ? 'max-w-5xl mx-auto py-2' : ''}`}>
            {/* Main Topic Banner */}
            <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 rounded-xl">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                {t.mainThemeBanner}
              </span>
              <p className="text-base sm:text-lg font-bold text-emerald-950 dark:text-emerald-200">
                {summaries.structured.temaUtama}
              </p>
            </div>

            {/* Muqaddimah & Wasiat Taqwa Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 rounded-xl">
                <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wide block mb-2">
                  {t.secMuqaddimah}
                </span>
                <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {summaries.structured.muqaddimah}
                </p>
              </div>

              <div className="p-4 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 rounded-xl">
                <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wide block mb-2">
                  {t.secWasiat}
                </span>
                <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {summaries.structured.wasiatTaqwa}
                </p>
              </div>
            </div>

            {/* Pembahasan Inti */}
            <div className="p-5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xs">
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wide block mb-3">
                {t.secPembahasan}
              </span>
              <ul className="space-y-3">
                {summaries.structured.pembahasanInti.map((point, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                      {index + 1}
                    </span>
                    <p className="text-xs sm:text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
                      {point}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Dalil Rujukan Cards (2 columns on wide PC screens) */}
            <div>
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wide block mb-3">
                {t.secDalil}
              </span>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                {summaries.structured.dalilRujukan.map((dalil, idx) => (
                  <div key={idx} className="p-4 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 rounded-xl flex flex-col justify-between shadow-2xs">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-emerald-900 dark:text-emerald-400">
                          {dalil.ayatAtauHadis}
                        </span>
                        <span className="text-[11px] font-mono text-stone-400 dark:text-stone-500">{t.referenceTag}</span>
                      </div>
                      {dalil.kutipanArabAtauLatin && (
                        <p className="font-arabic text-lg text-stone-900 dark:text-stone-100 leading-loose text-right dir-rtl mb-2">
                          {dalil.kutipanArabAtauLatin}
                        </p>
                      )}
                      <p className="text-xs text-stone-700 dark:text-stone-300 italic mb-3 leading-relaxed">
                        "{dalil.terjemahan}"
                      </p>
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 pt-2 border-t border-stone-200/80 dark:border-stone-800">
                      <span className="font-medium text-stone-700 dark:text-stone-300">{t.contextLabel}</span>
                      {dalil.konteksKhutbah}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Khutbah Kedua & Doa */}
            <div className="p-4 bg-stone-50 dark:bg-stone-950/40 border border-stone-200 dark:border-stone-800 rounded-xl">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wide block mb-1.5">
                {t.secKhutbah2}
              </span>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                {summaries.structured.khutbahKeduaDanDoa}
              </p>
            </div>
          </div>
        )}

        {/* Content for TAB 2: REFLEKSI JAMAAH & AMALAN SEPEKAN */}
        {activeTab === 'refleksi' && (
          <div className={`space-y-6 ${isFocusMode ? 'max-w-5xl mx-auto py-2' : ''}`}>
            {/* Pesan Hati (Tazkiyatun Nafs) */}
            <div className="p-5 bg-emerald-950 dark:bg-emerald-900 text-emerald-50 rounded-xl shadow-xs">
              <div className="flex items-center gap-2 mb-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                <span>{t.pesanHatiTitle}</span>
              </div>
              <p className="text-xs sm:text-sm lg:text-base leading-relaxed text-emerald-100">
                {summaries.refleksi.pesanHati}
              </p>
            </div>

            {/* Pertanyaan Muhasabah Diri */}
            <div className="p-5 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 rounded-xl">
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wide block mb-3">
                {t.muhasabahTitle}
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {summaries.refleksi.pertanyaanMuhasabah.map((q, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 p-3.5 bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 rounded-lg shadow-2xs">
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold text-xs mt-0.5">
                      {idx + 1}.
                    </span>
                    <p className="text-xs sm:text-sm text-stone-800 dark:text-stone-200 italic leading-snug">
                      "{q}"
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Rencana Amalan Praktis Sepekan */}
            <div className="p-5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wide">
                  {t.amalanTitle}
                </span>
                <span className="text-xs text-emerald-900 dark:text-emerald-400 font-semibold">
                  {t.amalanInstruction}
                </span>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                {summaries.refleksi.amalanPraktisSepekan.map((item, idx) => {
                  const isChecked = checkedAmalan[idx] || false;
                  return (
                    <div
                      key={idx}
                      onClick={() => toggleAmalan(idx)}
                      className={`p-3.5 border rounded-xl transition-all cursor-pointer flex items-start gap-3 ${
                        isChecked
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-stone-500 dark:text-stone-400'
                          : 'bg-[#FAF7F2] dark:bg-stone-950/60 border-stone-200 dark:border-stone-800 hover:border-emerald-300 dark:hover:border-emerald-700 text-stone-800 dark:text-stone-200 shadow-2xs'
                      }`}
                    >
                      <button
                        type="button"
                        className="mt-0.5 text-emerald-800 dark:text-emerald-400 shrink-0"
                      >
                        {isChecked ? (
                          <CheckSquare className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <Square className="w-5 h-5 text-stone-400 dark:text-stone-500" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs sm:text-sm font-bold ${isChecked ? 'line-through text-stone-500 dark:text-stone-500' : 'text-stone-900 dark:text-stone-100'}`}>
                            {item.amalan}
                          </span>
                          <span className="text-[10px] font-mono font-medium text-emerald-900 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950 px-1.5 py-0.5 rounded">
                            {item.kategori}
                          </span>
                        </div>
                        <p className={`text-xs ${isChecked ? 'text-stone-400 dark:text-stone-500' : 'text-stone-600 dark:text-stone-400'} leading-relaxed`}>
                          {item.keterangan}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mutiara Hikmah Quote Card */}
            <div className="p-6 bg-[#F5EFE6] dark:bg-stone-950/80 border border-amber-200/80 dark:border-amber-900/60 rounded-xl text-center relative overflow-hidden shadow-2xs">
              <Quote className="w-10 h-10 text-amber-300/40 dark:text-amber-500/20 absolute top-2 left-4 pointer-events-none" />
              <span className="text-xs font-bold text-amber-950 dark:text-amber-300 uppercase tracking-widest block mb-2">
                {t.mutiaraHikmahTitle}
              </span>
              <p className="text-sm sm:text-base font-serif italic text-stone-900 dark:text-stone-200 max-w-xl mx-auto leading-relaxed">
                "{summaries.refleksi.mutiaraHikmah}"
              </p>
            </div>
          </div>
        )}

        {/* Content for TAB 3: RINGKASAN EKSEKUTIF & KOMPILASI DALIL */}
        {activeTab === 'eksekutif' && (
          <div className={`space-y-6 ${isFocusMode ? 'max-w-5xl mx-auto py-2' : ''}`}>
            {/* Central Message Highlight */}
            <div className="p-5 bg-stone-900 dark:bg-stone-800 text-white rounded-xl shadow-xs">
              <span className="text-xs font-bold text-amber-400 dark:text-amber-300 uppercase tracking-wider block mb-1.5">
                {t.pesanSentralTitle}
              </span>
              <p className="text-sm sm:text-base lg:text-lg font-semibold leading-relaxed">
                {summaries.eksekutif.pesanSentral}
              </p>
            </div>

            {/* Quick Summary Paragraphs */}
            <div className="p-5 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 rounded-xl">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wide block mb-2">
                {t.quickSummaryTitle}
              </span>
              <p className="text-xs sm:text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
                {summaries.eksekutif.ringkasanCepat}
              </p>
            </div>

            {/* Key Points */}
            <div className="p-5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xs">
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wide block mb-3">
                {t.keyPointsTitle}
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {summaries.eksekutif.poinKunci.map((point, idx) => (
                  <div key={idx} className="p-3 bg-stone-50 dark:bg-stone-950/40 border border-stone-200/80 dark:border-stone-800 rounded-lg flex items-start gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-700 dark:bg-emerald-500 mt-1.5 shrink-0" />
                    <p className="text-xs sm:text-sm text-stone-800 dark:text-stone-200 leading-snug">
                      {point}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Kompilasi Dalil Utama */}
            <div>
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wide block mb-3">
                {t.dalilKompilasiTitle}
              </span>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                {summaries.eksekutif.kompilasiDalilUtama.map((dalil, idx) => (
                  <div key={idx} className="p-4 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 rounded-xl flex flex-col justify-between shadow-2xs">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-emerald-900 dark:text-emerald-400">
                          {dalil.ayatAtauHadis}
                        </span>
                      </div>
                      {dalil.kutipanArabAtauLatin && (
                        <p className="font-arabic text-base text-stone-900 dark:text-stone-100 leading-loose text-right dir-rtl mb-1.5">
                          {dalil.kutipanArabAtauLatin}
                        </p>
                      )}
                      <p className="text-xs text-stone-600 dark:text-stone-400 italic leading-relaxed">
                        "{dalil.terjemahan}"
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rekomendasi Tindak Lanjut */}
            <div className="p-4 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-start gap-3">
              <Compass className="w-5 h-5 text-emerald-800 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-xs font-bold text-emerald-950 dark:text-emerald-300 uppercase tracking-wide block mb-1">
                  {t.rekomendasiTitle}
                </span>
                <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 leading-relaxed">
                  {summaries.eksekutif.rekomendasiTindakLanjut}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
