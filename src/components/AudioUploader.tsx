/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Music,
  FileAudio,
  CheckCircle2,
  Loader2,
  Sparkles,
  AlertCircle,
  Lightbulb,
} from 'lucide-react';
import { AppLanguage } from '../types';
import { translations } from '../locales/translations';

interface AudioUploaderProps {
  onProcessAudio: (audioData: {
    audioBase64: string;
    mimeType: string;
    fileName: string;
    fileSize: string;
    audioBlobUrl: string;
  }) => Promise<void>;
  isProcessing: boolean;
  progressStep: string;
  language: AppLanguage;
}

export const AudioUploader: React.FC<AudioUploaderProps> = ({
  onProcessAudio,
  isProcessing,
  progressStep,
  language,
}) => {
  const t = translations[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<{
    file: File | null;
    audioBase64: string;
    mimeType: string;
    fileName: string;
    fileSize: string;
    audioBlobUrl: string;
  } | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoadingSample, setIsLoadingSample] = useState<string | null>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFile = (file: File) => {
    setErrorMessage(null);
    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|m4a|aac|ogg|webm)$/i)) {
      setErrorMessage(t.errorUnsupportedFormat);
      return;
    }

    // 50MB limit check (50 * 1024 * 1024 bytes)
    if (file.size > 50 * 1024 * 1024) {
      setErrorMessage(t.errorFileTooLarge);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64String = reader.result as string;
      const blobUrl = URL.createObjectURL(file);
      setSelectedFile({
        file,
        audioBase64: base64String,
        mimeType: file.type || 'audio/mp3',
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        audioBlobUrl: blobUrl,
      });
    };
    reader.onerror = () => {
      setErrorMessage(language === 'id' ? 'Gagal membaca berkas audio lokal.' : 'Failed to read local audio file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleLoadSample = async (sampleId: 'amanah' | 'sabar') => {
    try {
      setIsLoadingSample(sampleId);
      setErrorMessage(null);

      const response = await fetch('/api/khutbah/generate-sample-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleId }),
      });

      if (!response.ok) {
        throw new Error(language === 'id' ? 'Gagal memuat sampel rekaman khutbah dari server.' : 'Failed to load sample sermon from server.');
      }

      const data = await response.json();
      const rawBase64 = data.audioBase64;
      const mimeType = data.mimeType || 'audio/wav';
      const fullDataUri = `data:${mimeType};base64,${rawBase64}`;

      // Convert base64 to blob URL
      const byteCharacters = atob(rawBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);

      setSelectedFile({
        file: null,
        audioBase64: fullDataUri,
        mimeType,
        fileName: sampleId === 'amanah' ? 'sample_khutbah_amanah.wav' : 'sample_khutbah_kesabaran.wav',
        fileSize: formatFileSize(blob.size),
        audioBlobUrl: blobUrl,
      });
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || (language === 'id' ? 'Gagal menyiapkan audio contoh.' : 'Failed to prepare sample audio.'));
    } finally {
      setIsLoadingSample(null);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;
    await onProcessAudio({
      audioBase64: selectedFile.audioBase64,
      mimeType: selectedFile.mimeType,
      fileName: selectedFile.fileName,
      fileSize: selectedFile.fileSize,
      audioBlobUrl: selectedFile.audioBlobUrl,
    });
  };

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-6 sm:p-8 shadow-xs transition-colors">
      <div className="max-w-6xl mx-auto">
        {/* Header Title */}
        <div className="text-center mb-6 lg:mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
            {t.uploaderTitle}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-2xl mx-auto">
            {t.uploaderSubtitle}
          </p>
        </div>

        {/* Desktop 2-Column Responsive Grid on PC */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Dropzone, File preview, and Submit Action */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            {/* Drag & Drop Area */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => !isProcessing && fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-all cursor-pointer ${
                dragActive
                  ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40 dark:border-emerald-400'
                  : 'border-stone-300 dark:border-stone-700 hover:border-emerald-700/60 dark:hover:border-emerald-500 bg-[#FAF7F2]/60 dark:bg-stone-950/40'
              } ${isProcessing ? 'opacity-60 pointer-events-none' : ''}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.webm"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <div className="flex flex-col items-center justify-center gap-3">
                <div className="w-14 h-14 rounded-full bg-emerald-100/90 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 flex items-center justify-center shadow-2xs">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-sm sm:text-base font-semibold text-stone-900 dark:text-stone-100">
                    {t.dropzoneTitle}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    {t.dropzoneSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  className="mt-2 px-4 py-2 text-xs font-semibold text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/90 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-2xs"
                >
                  {t.browseFilesBtn}
                </button>
              </div>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Selected File Card */}
            {selectedFile && !isProcessing && (
              <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/90 dark:border-emerald-800 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-900 dark:bg-emerald-700 text-emerald-100 flex items-center justify-center shrink-0 shadow-2xs">
                    <FileAudio className="w-5 h-5 text-emerald-300 dark:text-emerald-100" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-emerald-950 dark:text-emerald-200 truncate">
                      {selectedFile.fileName}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      <span className="font-mono tabular-nums">{selectedFile.fileSize}</span>
                      <span>·</span>
                      <span>{selectedFile.mimeType}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                  }}
                  className="text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-rose-700 dark:hover:text-rose-400 px-2.5 py-1 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  {t.changeFileBtn}
                </button>
              </div>
            )}

            {/* Submit Process Button */}
            {selectedFile && !isProcessing && (
              <div className="pt-2">
                <button
                  onClick={handleSubmit}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold text-white bg-emerald-900 dark:bg-emerald-700 hover:bg-emerald-800 dark:hover:bg-emerald-600 rounded-xl active:scale-98 transition-all shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-emerald-300 dark:text-emerald-200" />
                  <span>{t.startProcessBtn}</span>
                </button>
              </div>
            )}

            {/* Processing State Indicator */}
            {isProcessing && (
              <div className="p-5 bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl">
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-emerald-800 dark:text-emerald-400 animate-spin shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                      {t.processingTitle}
                    </p>
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-0.5 font-medium">
                      {progressStep || (language === 'id' ? 'Sedang menghubungkan ke mesin AI...' : 'Connecting to AI model...')}
                    </p>
                  </div>
                </div>

                {/* Stepper details */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="flex items-center gap-2 text-emerald-950 dark:text-emerald-200 font-semibold p-2 bg-white/70 dark:bg-stone-900/80 rounded-lg border border-emerald-100 dark:border-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{t.step1}</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-950 dark:text-emerald-200 font-semibold p-2 bg-white/70 dark:bg-stone-900/80 rounded-lg border border-emerald-100 dark:border-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{t.step2}</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-950 dark:text-emerald-200 font-semibold p-2 bg-white/70 dark:bg-stone-900/80 rounded-lg border border-emerald-100 dark:border-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>{t.step3}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column on PC: Quick Samples & Pro Tips */}
          <div className="lg:col-span-5 flex flex-col space-y-4">
            {/* Quick Sample Selector */}
            <div className="p-5 bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wider">
                  {t.quickSampleTitle}
                </span>
                <span className="text-[11px] text-stone-500 dark:text-stone-400 font-mono">
                  {t.quickSampleBadge}
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 mb-3 leading-relaxed">
                {t.quickSampleDesc}
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleLoadSample('amanah')}
                  disabled={isLoadingSample !== null || isProcessing}
                  className="w-full text-left p-3 bg-white dark:bg-stone-900 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40 border border-stone-200 dark:border-stone-800 hover:border-emerald-300 dark:hover:border-emerald-700 rounded-xl transition-all group flex items-start gap-3 shadow-2xs"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-900/10 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:bg-emerald-900 group-hover:text-emerald-50 dark:group-hover:bg-emerald-700 transition-colors">
                    {isLoadingSample === 'amanah' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Music className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-stone-900 dark:text-stone-100 group-hover:text-emerald-950 dark:group-hover:text-emerald-300 truncate">
                      {t.sample1Title}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-1">
                      {t.sample1Desc}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoadSample('sabar')}
                  disabled={isLoadingSample !== null || isProcessing}
                  className="w-full text-left p-3 bg-white dark:bg-stone-900 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40 border border-stone-200 dark:border-stone-800 hover:border-emerald-300 dark:hover:border-emerald-700 rounded-xl transition-all group flex items-start gap-3 shadow-2xs"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-900/10 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:bg-emerald-900 group-hover:text-emerald-50 dark:group-hover:bg-emerald-700 transition-colors">
                    {isLoadingSample === 'sabar' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Music className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-stone-900 dark:text-stone-100 group-hover:text-emerald-950 dark:group-hover:text-emerald-300 truncate">
                      {t.sample2Title}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-1">
                      {t.sample2Desc}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Pro Tips Card */}
            <div className="p-4 sm:p-5 bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-xl">
              <div className="flex items-center gap-2 mb-2 text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wide">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{t.tipsTitle}</span>
              </div>
              <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">•</span>
                  <span><strong>{t.tip1Title}</strong> {t.tip1Desc}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">•</span>
                  <span><strong>{t.tip2Title}</strong> {t.tip2Desc}</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">•</span>
                  <span><strong>{t.tip3Title}</strong> {t.tip3Desc}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
