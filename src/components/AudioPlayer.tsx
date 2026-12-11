/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { AppLanguage } from '../types';
import { translations } from '../locales/translations';

interface AudioPlayerProps {
  audioUrl: string | null;
  title: string;
  language: AppLanguage;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ audioUrl, title, language }) => {
  const t = translations[language];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [audioUrl]);

  // Keyboard shortcut listener for PC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowLeft') {
        skipSeconds(-10);
      } else if (e.code === 'ArrowRight') {
        skipSeconds(10);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, duration]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(err => console.error('Audio play error:', err));
      setIsPlaying(true);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const skipSeconds = (seconds: number) => {
    if (!audioRef.current) return;
    const newTime = Math.min(Math.max(audioRef.current.currentTime + seconds, 0), duration);
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const cyclePlaybackRate = () => {
    const rates = [1.0, 1.25, 1.5, 1.75, 2.0];
    const currentIndex = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIndex + 1) % rates.length];
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds === 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!audioUrl) return null;

  // Waveform heights mock sequence
  const waveHeights = [20, 45, 75, 30, 90, 60, 40, 85, 95, 55, 35, 70, 80, 40, 60, 95, 50, 30, 75, 85, 60, 40, 90, 70, 35, 50, 80, 65, 45, 90, 30, 50];
  const progressRatio = duration > 0 ? currentTime / duration : 0;

  return (
    <div className="bg-[#FAF7F2] dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-xl p-4 sm:p-5 shadow-xs transition-colors">
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="flex flex-col gap-3">
        {/* Title, Status, and Controls header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
            <span className="font-semibold text-stone-800 dark:text-stone-200 truncate max-w-sm lg:max-w-xl">
              {title || t.playerDefaultTitle}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Desktop shortcut hint */}
            <span className="hidden lg:inline-block text-[11px] text-stone-400 dark:text-stone-500 font-mono">
              {t.playerShortcutHint}
            </span>
            <div className="flex items-center gap-1.5 font-mono tabular-nums text-xs bg-stone-100/90 dark:bg-stone-800 px-2.5 py-1 rounded-md text-stone-700 dark:text-stone-300">
              <span className="text-emerald-950 dark:text-emerald-300 font-bold">{formatTime(currentTime)}</span>
              <span>/</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        </div>

        {/* Desktop Waveform & Progress Scrubber */}
        <div className="relative pt-1">
          {/* Simulated Waveform Visualizer on wide screens */}
          <div className="hidden sm:flex items-end justify-between h-7 mb-1 px-1 gap-1 opacity-70">
            {waveHeights.map((height, i) => {
              const barRatio = i / waveHeights.length;
              const isPast = barRatio <= progressRatio;
              return (
                <div
                  key={i}
                  style={{ height: `${height}%` }}
                  className={`w-full rounded-full transition-all duration-150 ${
                    isPast
                      ? 'bg-emerald-800 dark:bg-emerald-500'
                      : 'bg-stone-300 dark:bg-stone-700'
                  } ${isPlaying && isPast ? 'animate-pulse' : ''}`}
                />
              );
            })}
          </div>

          {/* Interactive Progress Bar */}
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-2 bg-stone-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-emerald-800 dark:accent-emerald-500 focus:outline-none"
          />
        </div>

        {/* Primary Controls Row */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              onClick={() => skipSeconds(-10)}
              className="p-1.5 text-stone-600 dark:text-stone-400 hover:text-emerald-900 dark:hover:text-emerald-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
              title={t.rewind10}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={togglePlay}
              className="w-10 h-10 rounded-full bg-emerald-900 dark:bg-emerald-700 text-emerald-50 hover:bg-emerald-800 dark:hover:bg-emerald-600 flex items-center justify-center transition-transform active:scale-95 shadow-xs"
              title={isPlaying ? t.pauseAudio : t.playAudio}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              onClick={() => skipSeconds(10)}
              className="p-1.5 text-stone-600 dark:text-stone-400 hover:text-emerald-900 dark:hover:text-emerald-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
              title={t.forward10}
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={cyclePlaybackRate}
              className="px-2.5 py-1 text-xs font-mono font-medium text-stone-700 dark:text-stone-300 hover:text-emerald-950 dark:hover:text-emerald-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200/80 dark:hover:bg-stone-700 rounded-md transition-colors tabular-nums"
              title={t.speedTooltip}
            >
              {playbackRate}x
            </button>
            <button
              onClick={toggleMute}
              className="p-2 text-stone-600 dark:text-stone-400 hover:text-emerald-900 dark:hover:text-emerald-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
              title={isMuted ? t.unmuteTooltip : t.muteTooltip}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-600 dark:text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
