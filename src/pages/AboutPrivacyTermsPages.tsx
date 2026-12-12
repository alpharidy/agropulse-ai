import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Github, Linkedin, Mail, User } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { COCOA_PODS_IMAGE } from '../data/agriculturalKnowledge';

export const AboutPage: React.FC = () => {
  const reasons = [
    {
      title: 'Early Crop Disease Identification',
      body: 'Helps farmers examine leaf symptoms early before foliar spots or viral mottling destroy full-field yields.',
    },
    {
      title: 'Accessible Agricultural Intelligence',
      body: 'Combines structured crop knowledge, weather forecasts, and market awareness in one clean mobile-first experience.',
    },
    {
      title: 'AI-Assisted Farming Support',
      body: 'Server-side Gemini Vision inspection delivers honest, qualified guidance with clear limitations and extension disclaimers.',
    },
    {
      title: 'Offline Access to Saved Resources',
      body: 'IndexedDB and Service Worker caching ensure saved scans, guides, and recent weather remain accessible in low-signal rural areas.',
    },
    {
      title: 'Practical Recommendations for Farmers',
      body: 'Focuses on achievable cultural management, clean seed/stem selection, and regulatory-safe practices.',
    },
    {
      title: 'Improved Agricultural Awareness',
      body: 'Connects farmers, extension officers, and agricultural communities in English, Yoruba, Hausa, Igbo, and Pidgin.',
    },
  ];

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7">
            <p className="text-xs font-semibold text-[#14532D] mb-2">About AgroPulse</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111C15] tracking-tight">
              Smarter Farming. Healthier Crops. Stronger Communities.
            </h1>
            <p className="mt-4 text-base text-stone-600 leading-relaxed">
              AgroPulse is an offline-first AI crop doctor, agricultural intelligence, and climate advisory platform designed with Nigeria and West Africa at its heart, and engineered for international agricultural collaboration.
            </p>
          </div>
          <div className="md:col-span-5 h-60 rounded-2xl overflow-hidden border border-stone-200">
            <img
              src={COCOA_PODS_IMAGE}
              alt="West African cocoa tree pods"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        <section>
          <h2 className="font-display text-2xl font-bold text-[#111C15] mb-6">Why AgroPulse?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {reasons.map((r) => (
              <div key={r.title} className="p-6 rounded-xl bg-white border border-stone-200">
                <h3 className="font-display text-base font-bold text-[#111C15]">{r.title}</h3>
                <p className="mt-2 text-sm text-stone-600 leading-relaxed">{r.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-white border border-stone-200 p-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="w-28 h-28 rounded-full border-2 border-dashed border-[#14532D]/40 bg-[#ECFDF5] flex flex-col items-center justify-center text-[#14532D] shrink-0">
              <User className="w-8 h-8" />
              <span className="font-display text-xs font-bold mt-1">YR</span>
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-[#111C15]">Yusuf Ridwanulahi Adeleke</h2>
              <p className="text-sm text-stone-600 mt-1">Frontend Web Developer &amp; Student Innovator</p>
              <p className="mt-4 text-sm text-stone-700 leading-relaxed">
                “I see technology, especially Artificial Intelligence, as a powerful tool for problem-solving and nation-building. AgroPulse was created to help farmers detect crop diseases quickly, even without internet access, making AI more accessible to rural communities. I believe technology should be practical, inclusive, and capable of improving lives.”
              </p>
              <p className="mt-3 text-sm text-stone-600 leading-relaxed">
                Vision: “My vision is to build innovative digital solutions that solve real-world challenges in agriculture, healthcare, education, and other sectors, using technology to create lasting impact in Nigeria and beyond.”
              </p>
              <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium">
                <a
                  href="https://yusuf-ridwanulahi-adeleke.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#14532D] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Portfolio
                </a>
                <a
                  href="https://github.com/alpharidy/Yusuf-Ridwanulahi-Adeleke"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#14532D] hover:underline"
                >
                  <Github className="w-3.5 h-3.5" /> GitHub
                </a>
                <a
                  href="https://www.linkedin.com/in/yusuf-ridwanulahi-adeleke-ab1465373/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#14532D] hover:underline"
                >
                  <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                </a>
                <a
                  href="mailto:yusufridwanulahiadeleke@gmail.com"
                  className="inline-flex items-center gap-1.5 text-[#14532D] hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" /> yusufridwanulahiadeleke@gmail.com
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
};

export const PrivacyPage: React.FC = () => (
  <PublicLayout>
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#111C15]">AgroPulse Privacy Policy</h1>
      <p className="text-sm text-stone-500">Last updated: December 2026</p>
      <div className="space-y-4 text-sm text-stone-700 leading-relaxed bg-white border border-stone-200 rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#111C15]">1. Farmer Data &amp; Image Control</h2>
        <p>
          Farmers have direct control over whether submitted leaf images are retained in their personal scan history. When you disable image retention during a scan or in your Profile settings, only the structured text diagnosis summary is saved. We never use farmer images for model training without explicit opt-in consent.
        </p>
        <h2 className="font-display text-lg font-semibold text-[#111C15]">2. Location Privacy on Disease Reports</h2>
        <p>
          Regional disease reports and outbreak maps display state or broad agricultural zone only. Precise farm GPS coordinates, phone numbers, and email addresses are never exposed publicly.
        </p>
        <h2 className="font-display text-lg font-semibold text-[#111C15]">3. PII Isolation &amp; Account Deletion</h2>
        <p>
          Account email addresses and optional phone numbers are stored in a strictly owner-isolated private subcollection. You can request data deletion or clear local offline device storage at any time from your <Link to="/profile" className="text-[#14532D] underline">Profile &amp; Privacy</Link> settings.
        </p>
      </div>
    </div>
  </PublicLayout>
);

export const TermsPage: React.FC = () => (
  <PublicLayout>
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#111C15]">AgroPulse Terms of Use</h1>
      <p className="text-sm text-stone-500">Last updated: December 2026</p>
      <div className="space-y-4 text-sm text-stone-700 leading-relaxed bg-white border border-stone-200 rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#111C15]">1. AI Agricultural Guidance Disclaimer</h2>
        <p>
          AgroPulse provides AI-assisted agricultural guidance. Its predictions are not a substitute for professional diagnosis from a qualified agricultural extension officer or plant-health specialist. Confidence indicators represent an AI model’s visual pattern assessment, not a clinically or scientifically validated probability of disease.
        </p>
        <h2 className="font-display text-lg font-semibold text-[#111C15]">2. Chemical &amp; Pesticide Safety</h2>
        <p>
          AgroPulse does not authorize or prescribe regulated agrochemicals. Always follow local national agricultural regulations, read manufacturer product labels, wear appropriate personal protective equipment, and consult a qualified extension agent before applying crop protection products.
        </p>
        <h2 className="font-display text-lg font-semibold text-[#111C15]">3. Community Conduct</h2>
        <p>
          Farmers and extension officers participating in community discussions agree to share respectful, constructive agricultural advice without spam or misleading product promotions.
        </p>
      </div>
    </div>
  </PublicLayout>
);
