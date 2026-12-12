import React from 'react';
import { Globe, Volume2, VolumeX } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../lib/i18n';
import { useLanguage } from '../context/LanguageContext';
import type { SupportedLanguage } from '../types';

export const LanguageBar: React.FC<{ sampleSpeechText?: string }> = ({ sampleSpeechText }) => {
  const { language, setLanguage, t, isSpeaking, speak, stopAudio } = useLanguage();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5">
        <Globe className="w-3.5 h-3.5 text-[#14532D]" />
        <label htmlFor="lang-select" className="sr-only">
          Select Language
        </label>
        <select
          id="lang-select"
          value={language}
          onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
          className="bg-transparent text-xs font-medium text-[#111C15] focus:outline-none cursor-pointer"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.nativeLabel}
            </option>
          ))}
        </select>
      </div>

      {sampleSpeechText && (
        <button
          type="button"
          onClick={() => (isSpeaking ? stopAudio() : speak(sampleSpeechText))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-[#14532D] hover:bg-stone-50 transition-colors cursor-pointer min-h-[36px]"
        >
          {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{isSpeaking ? t.stopSpeakLabel : t.speakLabel}</span>
        </button>
      )}
    </div>
  );
};
