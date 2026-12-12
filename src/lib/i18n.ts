import type { SupportedLanguage } from '../types';

export const LANGUAGE_OPTIONS: Array<{
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  speechLang: string;
}> = [
  { code: 'en', label: 'English', nativeLabel: 'English', speechLang: 'en-NG' },
  { code: 'yo', label: 'Yoruba', nativeLabel: 'Yorùbá', speechLang: 'yo-NG' },
  { code: 'ha', label: 'Hausa', nativeLabel: 'Hausa', speechLang: 'ha-NG' },
  { code: 'ig', label: 'Igbo', nativeLabel: 'Igbo', speechLang: 'ig-NG' },
  { code: 'pcm', label: 'Pidgin', nativeLabel: 'Nigerian Pidgin', speechLang: 'en-NG' },
];

export const TRANSLATIONS: Record<
  SupportedLanguage,
  {
    tagline: string;
    heroHeadline: string;
    heroSub: string;
    startDiagnosis: string;
    explorePlatform: string;
    offlineNotice: string;
    navDiagnose: string;
    navDashboard: string;
    navWeather: string;
    navCrops: string;
    navCommunity: string;
    speakLabel: string;
    stopSpeakLabel: string;
  }
> = {
  en: {
    tagline: 'Smarter Farming. Healthier Crops. Stronger Communities.',
    heroHeadline: 'Helping Farmers Detect Crop Diseases Before They Destroy Harvests.',
    heroSub:
      'Meet AgroPulse, your intelligent agricultural companion. Identify crop diseases, understand your plants, receive practical treatment guidance, and make smarter farming decisions.',
    startDiagnosis: 'Start Free Diagnosis',
    explorePlatform: 'Explore AgroPulse',
    offlineNotice:
      'You are offline. Your saved agricultural resources remain available. Connect to the internet to use cloud AI analysis.',
    navDiagnose: 'Diagnose Leaf',
    navDashboard: 'Dashboard',
    navWeather: 'Weather',
    navCrops: 'Crop Library',
    navCommunity: 'Community',
    speakLabel: 'Listen aloud',
    stopSpeakLabel: 'Stop audio',
  },
  yo: {
    tagline: 'Àgbẹ̀ Ọlọ́gbọ́n. Ohun Ọ̀gbìn Tó Dára. Àwùjọ Tó Lágbára.',
    heroHeadline: 'Rí Àrùn Ohun Ọ̀gbìn Kí Ó Tó Ba Ìkórè Jẹ́.',
    heroSub:
      'AgroPulse ń ran àwọn àgbẹ̀ lọ́wọ́ láti ṣàwárí àrùn ewé, gba ìmọ̀ràn ìtọ́jú tó ṣeé ṣe, àti láti mọ ojú ọjọ́ fún èso tó pọ̀ sí i.',
    startDiagnosis: 'Bẹ̀rẹ̀ Àyẹ̀wò Ọ̀fẹ́',
    explorePlatform: 'Ṣàwárí AgroPulse',
    offlineNotice:
      'O ò ní ìsopọ̀ ayélujára lọ́wọ́lọ́wọ́. Àwọn ìtọ́sọ́nà tí o ti pamọ́ wà lórí ẹ̀rọ rẹ. Sopọ̀ mọ́ ayélujára fún àyẹ̀wò AI.',
    navDiagnose: 'Àyẹ̀wò Ewé',
    navDashboard: 'Pátákó Iṣẹ́',
    navWeather: 'Ojú Ọjọ́',
    navCrops: 'Àwọn Ohun Ọ̀gbìn',
    navCommunity: 'Àwùjọ Àgbẹ̀',
    speakLabel: 'Gbọ́ lóhùn',
    stopSpeakLabel: 'Dá ohùn dúró',
  },
  ha: {
    tagline: 'Noma Mai Wayo. Amfani Mai Lafiya. Al’umma Mai Karfi.',
    heroHeadline: 'Taimakawa Manoma Gano Cututtukan Shuka Kafin Su Lalata Amfani.',
    heroSub:
      'AgroPulse abokin aikin gona ne mai basira. Gano cututtukan ganye, fahimci shukokinka, sami shawarar magani da hasashen yanayi cikin sauƙi.',
    startDiagnosis: 'Fara Binciken Ganye',
    explorePlatform: 'Bincika AgroPulse',
    offlineNotice:
      'Ba ka da intanet yanzu. Bayanan da ka adana suna nan a na’urarka. Haɗa intanet don amfani da binciken AI.',
    navDiagnose: 'Binciken Ganye',
    navDashboard: 'Shafin Manomi',
    navWeather: 'Yanayi',
    navCrops: 'Shukoki',
    navCommunity: 'Al’umma',
    speakLabel: 'Saurara',
    stopSpeakLabel: 'Dakatar da murya',
  },
  ig: {
    tagline: 'Ọrụ Ugbo Mara Mma. Ihe Ọkụkụ Dị Mma. Obodo Soro Ike.',
    heroHeadline: 'Na-enyere Ndị Ọrụ Ugbo Aka Ịchọpụta Ọrịa Ọkụkụ Tupu Ha Ebibie Ihe.',
    heroSub:
      'AgroPulse bụ enyi ọrụ ugbo nwere ọgụgụ isi. Chọpụta ọrịa akwụkwọ, nweta ndụmọdụ ọgwụgwọ dị mfe, ma mara maka ihu igwe.',
    startDiagnosis: 'Malite Nnyocha N’efu',
    explorePlatform: 'Nyochaa AgroPulse',
    offlineNotice:
      'Ị nọghị na ịntanetị ugbu a. Ihe ị chekwara dị na ekwentị gị. Jikọọ na ịntanetị iji mee nnyocha AI.',
    navDiagnose: 'Nyochaa Akwụkwọ',
    navDashboard: 'Dashboard',
    navWeather: 'Ihu Igwe',
    navCrops: 'Ihe Ọkụkụ',
    navCommunity: 'Ndị Ọrụ Ugbo',
    speakLabel: 'Gee ntị',
    stopSpeakLabel: 'Kwụsị ụda',
  },
  pcm: {
    tagline: 'Beta Farming. Healthy Crops. Strong Community.',
    heroHeadline: 'Help Farmers Catch Crop Sickness Before E Spoil Harvest.',
    heroSub:
      'Meet AgroPulse, your smart farming partner. Check crop leaf sickness, get clear treatment advice, and check weather update wey go help your farm grow.',
    startDiagnosis: 'Start Free Leaf Check',
    explorePlatform: 'Check AgroPulse',
    offlineNotice:
      'Network no dey right now. All your saved guides and old checks still dey your phone. Connect internet to run new AI leaf scan.',
    navDiagnose: 'Check Leaf',
    navDashboard: 'My Farm Hub',
    navWeather: 'Weather',
    navCrops: 'Crops Guide',
    navCommunity: 'Farmers Talk',
    speakLabel: 'Hear am loud',
    stopSpeakLabel: 'Stop voice',
  },
};

export function speakAloud(text: string, lang: SupportedLanguage): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const matched = LANGUAGE_OPTIONS.find((l) => l.code === lang);
    utterance.lang = matched?.speechLang || 'en-NG';
    utterance.rate = 0.94;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
