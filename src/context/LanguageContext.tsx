import React, { createContext, useContext, useEffect, useState } from 'react';
import { speakAloud, stopSpeaking, TRANSLATIONS } from '../lib/i18n';
import type { SupportedLanguage } from '../types';

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (typeof TRANSLATIONS)['en'];
  isSpeaking: boolean;
  speak: (text: string) => void;
  stopAudio: () => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const STORAGE_KEY = 'agropulse_preferred_language';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as SupportedLanguage | null;
      if (saved && ['en', 'yo', 'ha', 'ig', 'pcm'].includes(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'en';
  });

  const [isSpeaking, setIsSpeaking] = useState(false);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  };

  const speak = (text: string) => {
    const started = speakAloud(text, language);
    if (started) {
      setIsSpeaking(true);
    }
  };

  const stopAudio = () => {
    stopSpeaking();
    setIsSpeaking(false);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (!window.speechSynthesis.speaking && isSpeaking) {
          setIsSpeaking(false);
        }
      }
    }, 600);
    return () => clearInterval(timer);
  }, [isSpeaking]);

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language],
        isSpeaking,
        speak,
        stopAudio,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
