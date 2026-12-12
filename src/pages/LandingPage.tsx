import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CloudSun,
  Cpu,
  ExternalLink,
  Github,
  Globe,
  Linkedin,
  Mail,
  MapPin,
  ShieldCheck,
  Sprout,
  User,
  WifiOff,
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { LanguageBar } from '../components/LanguageBar';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useLanguage } from '../context/LanguageContext';
import {
  CASSAVA_FIELD_IMAGE,
  COCOA_PODS_IMAGE,
  DIAGNOSIS_LEAF_IMAGE,
  EXTENSION_VISIT_IMAGE,
  HERO_FARMER_IMAGE,
  MAIZE_HARVEST_IMAGE,
} from '../data/agriculturalKnowledge';

export const LandingPage: React.FC = () => {
  const { t } = useLanguage();

  const problemPoints = [
    {
      title: 'Preventable Yield Losses',
      body: 'According to the Food and Agriculture Organization (FAO), plant pests and diseases account for significant global crop production losses each year—threatening smallholder food supply and household income.',
    },
    {
      title: 'Delayed Specialist Access',
      body: 'Many rural farming communities have limited access to trained agricultural extension officers, leaving subtle early leaf symptoms unchecked until harvest is compromised.',
    },
    {
      title: 'Limited Rural Connectivity',
      body: 'Cloud-only agricultural apps fail in low-bandwidth farming zones. Farmers need saved guides, past diagnoses, and field notes available offline on standard smartphones.',
    },
    {
      title: 'Language & Climate Barriers',
      body: 'Technical agronomic advice rarely reaches farmers in Yoruba, Hausa, Igbo, or Pidgin, while shifting West African rainfall patterns complicate planting and spraying decisions.',
    },
  ];

  const howItWorksSteps = [
    {
      step: '01',
      title: 'Capture or Upload a Leaf Photo',
      body: 'Take a clear photograph of an affected crop leaf using your phone camera or select an image from your gallery.',
    },
    {
      step: '02',
      title: 'AI Vision Inspection',
      body: 'AgroPulse sends the image securely to our server-side vision model to examine leaf lesions, discolouration, texture, and image clarity.',
    },
    {
      step: '03',
      title: 'Structured Guidance & Confidence',
      body: 'Receive the detected plant species, possible condition, visual confidence context, observed symptoms, and practical management steps—or an honest "Unable to determine" notice.',
    },
    {
      step: '04',
      title: 'Save Offline & Monitor Health',
      body: 'Store diagnoses on your device via IndexedDB, sync to your cloud account when signal returns, and track crop health across seasons.',
    },
  ];

  const impactAreas = [
    {
      title: 'Food Security',
      text: 'Earlier field detection helps smallholder households protect staple cassava, maize, yam, rice, and vegetable harvests before diseases spread across entire plots.',
    },
    {
      title: 'Agricultural Productivity',
      text: 'Timely cultural management and resistant-variety awareness reduce wasted inputs and support healthier crop stands.',
    },
    {
      title: 'Rural Development',
      text: 'Bridges smallholder farmers, cooperatives, and extension officers with shared diagnostic logs and regional outbreak awareness.',
    },
    {
      title: 'Climate Resilience',
      text: 'Combines 7-day meteorological forecasts with practical irrigation, planting, and foliar spraying guidance.',
    },
    {
      title: 'Accessible Knowledge',
      text: 'Offline-first guides and multi-language summaries with voice playback lower literacy and connectivity barriers.',
    },
    {
      title: 'Women in Agriculture',
      text: 'Designed for mobile-first ease of use so women farmers, processors, and cooperative leaders can access crop intelligence directly from the field.',
    },
  ];

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b border-stone-200 bg-[#FAFBF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#14532D] mb-3">
                {t.tagline}
              </p>
              <h1
                className="font-display font-bold text-[#111C15] tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.15rem, 4vw, 3.45rem)', textWrap: 'balance' }}
              >
                {t.heroHeadline}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
                {t.heroSub}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/diagnose"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors min-h-[48px]"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t.startDiagnosis}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-stone-300 bg-white text-sm font-semibold text-[#111C15] hover:bg-stone-50 transition-colors min-h-[48px]"
                >
                  <span>{t.explorePlatform}</span>
                </Link>
                <PWAInstallButton />
              </div>

              <div className="mt-5">
                <LanguageBar sampleSpeechText={`${t.heroHeadline} ${t.heroSub}`} />
              </div>

              {/* Clean unboxed trust indicators */}
              <div className="mt-8 pt-6 border-t border-stone-200 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-stone-600">
                <span>AI-assisted crop analysis</span>
                <span aria-hidden="true" className="text-stone-400">·</span>
                <span>Designed for African agriculture</span>
                <span aria-hidden="true" className="text-stone-400">·</span>
                <span>Offline-ready tools</span>
                <span aria-hidden="true" className="text-stone-400">·</span>
                <span>Farmer-focused experience</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[300px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-stone-200 bg-emerald-950">
                <img
                  src={HERO_FARMER_IMAGE}
                  alt="Nigerian smallholder farmer examining healthy green cassava and maize leaves in morning sunlight"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-xs font-medium text-emerald-200">
                    Nigeria &amp; West Africa Priority Crops
                  </p>
                  <p className="mt-1 text-sm sm:text-base font-medium leading-snug">
                    Cassava, Maize, Tomato, Pepper, Cocoa, Yam, Plantain, Banana, Cowpea &amp; Rice
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-16 lg:py-20 bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold text-[#14532D] tracking-wide mb-2">The Challenge</p>
            <h2
              className="font-display text-2xl sm:text-4xl font-bold text-[#111C15] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Millions of Farmers Face Crop Losses They Could Have Prevented.
            </h2>
            <p className="mt-4 text-base text-stone-600 leading-relaxed">
              Early visual signs on leaves often appear days or weeks before severe yield damage. Yet rural farmers frequently lack timely diagnostic support, localized extension guidance, and reliable mobile internet.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {problemPoints.map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-xl bg-[#FAFBF8] border border-stone-200 flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#111C15]">{item.title}</h3>
                  <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solution & Features Bento */}
      <section id="features" className="py-16 lg:py-20 bg-[#FAFBF8] border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#14532D] tracking-wide mb-2">Platform Capabilities</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#111C15] tracking-tight">
                Practical Agricultural Intelligence Built for Real Field Conditions
              </h2>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#14532D] hover:underline shrink-0"
            >
              <span>Open Farmer Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link
              to="/diagnose"
              className="lg:col-span-2 group rounded-2xl overflow-hidden bg-white border border-stone-200 grid grid-cols-1 sm:grid-cols-2 hover:border-[#14532D]/40 transition-colors"
            >
              <div className="p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] text-[#14532D] flex items-center justify-center mb-4">
                    <Camera className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#111C15]">
                    AI-Assisted Leaf Disease Detection
                  </h3>
                  <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">
                    Upload or capture leaf photos for real vision-model inspection. Returns possible condition, observed symptoms, severity indicators, and safe next steps—or honestly flags unclear non-leaf photos.
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D] group-hover:translate-x-0.5 transition-transform">
                  Launch Leaf Scanner <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="min-h-[220px] bg-stone-100">
                <img
                  src={DIAGNOSIS_LEAF_IMAGE}
                  alt="Macro view of healthy cassava and tomato leaves"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </Link>

            <Link
              to="/weather"
              className="group rounded-2xl p-6 sm:p-8 bg-white border border-stone-200 hover:border-[#14532D]/40 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] text-[#14532D] flex items-center justify-center mb-4">
                  <CloudSun className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#111C15]">Weather &amp; Climate Advisory</h3>
                <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">
                  Live 7-day meteorological forecasts paired with planting windows, irrigation timing, and wind/rain foliar spraying checks.
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                Check Farm Weather <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              to="/crops"
              className="group rounded-2xl overflow-hidden bg-white border border-stone-200 hover:border-[#14532D]/40 transition-colors flex flex-col"
            >
              <div className="h-44 bg-stone-100 overflow-hidden">
                <img
                  src={CASSAVA_FIELD_IMAGE}
                  alt="West African cassava plantation ridges"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111C15]">
                    West African Crop &amp; Treatment Library
                  </h3>
                  <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                    Detailed disease symptoms, cultural sanitation, and safety-first pesticide guidance for 10 priority regional crops.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                  Browse 10 Crops <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>

            <Link
              to="/history"
              className="group rounded-2xl p-6 bg-white border border-stone-200 hover:border-[#14532D]/40 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] text-[#14532D] flex items-center justify-center mb-4">
                  <WifiOff className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#111C15]">
                  Offline-First PWA &amp; IndexedDB Sync
                </h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                  Install AgroPulse to your phone home screen. View saved scans, cached guides, and cached weather offline—with automatic cloud sync when signal returns.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                View Scan History <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              to="/outbreaks"
              className="group rounded-2xl overflow-hidden bg-white border border-stone-200 hover:border-[#14532D]/40 transition-colors flex flex-col"
            >
              <div className="h-44 bg-stone-100 overflow-hidden">
                <img
                  src={EXTENSION_VISIT_IMAGE}
                  alt="Nigerian agricultural extension officer advising smallholder farmers"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111C15]">
                    Extension Desk &amp; Outbreak Map
                  </h3>
                  <p className="mt-2 text-sm text-stone-600 leading-relaxed">
                    Submit privacy-safe disease reports for extension officer review and monitor regional outbreak trends across Nigeria.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                  Open Monitoring Map <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 lg:py-20 bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#14532D] tracking-wide mb-2">How It Works</p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#111C15] tracking-tight">
              Four Simple Steps From Leaf Photo to Actionable Field Care
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {howItWorksSteps.map((s) => (
              <div key={s.step} className="p-6 rounded-xl bg-[#FAFBF8] border border-stone-200">
                <span className="font-mono text-sm font-semibold text-[#14532D] tabular-nums">{s.step}</span>
                <h3 className="mt-3 font-display text-lg font-bold text-[#111C15]">{s.title}</h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Impact & Why AgroPulse */}
      <section className="py-16 lg:py-20 bg-[#14532D] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-emerald-200 tracking-wide mb-2">Potential Impact</p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                Designed to Strengthen Harvests and Rural Resilience
              </h2>
              <p className="mt-4 text-sm sm:text-base text-emerald-100/90 leading-relaxed">
                AgroPulse is built to support agricultural pilot programmes, cooperatives, NGOs, and individual farmers without making exaggerated claims. Every platform statistic inside the dashboard reflects real database activity.
              </p>
              <div className="mt-6 rounded-xl overflow-hidden border border-white/15 h-52">
                <img
                  src={MAIZE_HARVEST_IMAGE}
                  alt="Healthy green maize farm in Nigeria"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {impactAreas.map((area) => (
                <div key={area.title} className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-display text-base font-semibold text-white">{area.title}</h3>
                  <p className="mt-1.5 text-sm text-emerald-100/85 leading-relaxed">{area.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Built With Technology Showcase */}
      <section className="py-16 bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#14532D] tracking-wide mb-2">Architecture</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111C15] tracking-tight">
                Built With Modern Web &amp; AI Technologies
              </h2>
              <p className="mt-3 text-sm text-stone-600 leading-relaxed">
                AgroPulse separates active production capabilities from planned future extensions so agricultural partners and evaluators have complete technical transparency.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 rounded-xl bg-[#FAFBF8] border border-stone-200">
                <h3 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#14532D]" />
                  Active Implemented Stack
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-stone-700">
                  <li>React 19, TypeScript &amp; Tailwind CSS v4</li>
                  <li>Node.js &amp; Express Server-Side API Runtime</li>
                  <li>Google Gemini Vision API (server-side @google/genai)</li>
                  <li>Firebase Authentication &amp; Cloud Firestore (RBAC)</li>
                  <li>IndexedDB, Service Worker &amp; PWA Manifest</li>
                  <li>Open-Meteo Meteorological Forecast API</li>
                  <li>Interactive Vector Geo-Mapping (Nigeria &amp; West Africa)</li>
                </ul>
              </div>

              <div className="p-6 rounded-xl bg-[#FAFBF8] border border-stone-200">
                <h3 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-stone-600" />
                  Planned / Configurable Extensions
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-stone-600">
                  <li>TensorFlow Lite / ONNX Runtime for on-device offline leaf inference (architecture ready; cloud Gemini active now)</li>
                  <li>Africa’s Talking live USSD shortcode &amp; SMS gateway (webhook ready; requires telecom credentials)</li>
                  <li>External commodity market API feed &amp; Mapbox tiles (optional credentials)</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Meet the Creator */}
      <section className="py-16 lg:py-20 bg-[#FAFBF8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-white border border-stone-200 p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4 flex flex-col items-center text-center">
              {/* Circular placeholder per creator specification — no generated photo */}
              <div
                className="w-36 h-36 rounded-full border-2 border-dashed border-[#14532D]/40 bg-[#ECFDF5] flex flex-col items-center justify-center text-[#14532D]"
                aria-label="Creator profile photo placeholder"
              >
                <User className="w-10 h-10 mb-1" />
                <span className="font-display text-sm font-bold">YR</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#111C15]">
                Yusuf Ridwanulahi Adeleke
              </h3>
              <p className="text-sm text-stone-600 mt-1">
                Frontend Web Developer &amp; Student Innovator
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <a
                  href="https://yusuf-ridwanulahi-adeleke.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:border-[#14532D] hover:text-[#14532D] transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" /> Portfolio
                </a>
                <a
                  href="https://github.com/alpharidy/Yusuf-Ridwanulahi-Adeleke"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:border-[#14532D] hover:text-[#14532D] transition-colors"
                >
                  <Github className="w-3.5 h-3.5" /> GitHub
                </a>
                <a
                  href="https://www.linkedin.com/in/yusuf-ridwanulahi-adeleke-ab1465373/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:border-[#14532D] hover:text-[#14532D] transition-colors"
                >
                  <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                </a>
                <a
                  href="https://www.facebook.com/profile.php?id=61580658540"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:border-[#14532D] hover:text-[#14532D] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> RidForTech
                </a>
                <a
                  href="mailto:yusufridwanulahiadeleke@gmail.com"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:border-[#14532D] hover:text-[#14532D] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" /> Email
                </a>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#14532D] tracking-wide mb-2">Meet the Creator</p>
                <blockquote className="text-base sm:text-lg text-[#111C15] leading-relaxed font-medium">
                  “I see technology, especially Artificial Intelligence, as a powerful tool for problem-solving and nation-building. AgroPulse was created to help farmers detect crop diseases quickly, even without internet access, making AI more accessible to rural communities. I believe technology should be practical, inclusive, and capable of improving lives.”
                </blockquote>
              </div>

              <div className="p-5 rounded-xl bg-[#FAFBF8] border border-stone-200">
                <h4 className="font-display text-sm font-bold text-[#111C15]">Vision</h4>
                <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
                  “My vision is to build innovative digital solutions that solve real-world challenges in agriculture, healthcare, education, and other sectors, using technology to create lasting impact in Nigeria and beyond.”
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors"
                >
                  <Sprout className="w-4 h-4" />
                  Why AgroPulse &amp; Project Overview
                </Link>
                <Link
                  to="/guides"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-[#111C15] hover:bg-stone-50 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-[#14532D]" />
                  Explore Farming Guides
                </Link>
                <Link
                  to="/outbreaks"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-[#111C15] hover:bg-stone-50 transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#14532D]" />
                  Regional Monitoring
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
