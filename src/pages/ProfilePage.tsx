import React, { useState } from 'react';
import { CheckCircle2, LogIn, LogOut, Save, Shield, Trash2 } from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { NIGERIA_LOCATIONS, PRIORITY_CROP_NAMES } from '../data/agriculturalKnowledge';
import { LANGUAGE_OPTIONS } from '../lib/i18n';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { SupportedLanguage } from '../types';

export const ProfilePage: React.FC = () => {
  const { user, role, profile, privateInfo, signInWithGoogle, signOut, refreshProfile } = useAuth();
  const { setLanguage } = useLanguage();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [stateName, setStateName] = useState(profile?.state || 'Oyo');
  const [prefLang, setPrefLang] = useState<SupportedLanguage>(profile?.preferredLanguage || 'en');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(profile?.primaryCrops || ['Cassava', 'Maize']);
  const [farmSize, setFarmSize] = useState(String(profile?.farmSizeHectares ?? ''));

  const [phone, setPhone] = useState(privateInfo?.phone || '');
  const [consentRetention, setConsentRetention] = useState(privateInfo?.consentImageRetention ?? false);
  const [consentTraining, setConsentTraining] = useState(privateInfo?.consentModelTraining ?? false);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const toggleCrop = (crop: string) => {
    setSelectedCrops((prev) =>
      prev.includes(crop) ? prev.filter((c) => c !== crop) : prev.length < 10 ? [...prev, crop] : prev
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) return;
    setSaving(true);
    setSavedMsg(null);
    const loc = NIGERIA_LOCATIONS.find((l) => l.state === stateName);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim().slice(0, 100) || 'AgroPulse Farmer',
        state: stateName,
        region: loc?.region || 'Nigeria',
        preferredLanguage: prefLang,
        primaryCrops: selectedCrops,
        ...(farmSize && Number.isFinite(Number(farmSize)) ? { farmSizeHectares: Number(farmSize) } : {}),
        updatedAt: serverTimestamp(),
      });

      await setDoc(
        doc(db, 'users', user.uid, 'private', 'info'),
        {
          uid: user.uid,
          email: user.email || '',
          ...(phone.trim() ? { phone: phone.trim().slice(0, 30) } : {}),
          consentImageRetention: consentRetention,
          consentModelTraining: consentTraining,
          deletionRequested: Boolean(privateInfo?.deletionRequested),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      setLanguage(prefLang);
      await refreshProfile();
      setSavedMsg('Profile and privacy preferences saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRequestDeletion = async () => {
    if (!user || !user.emailVerified) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'private', 'info'), {
        deletionRequested: true,
        deletionRequestedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      setSavedMsg('Data deletion request recorded for administrator processing.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/private/info`);
    }
  };

  return (
    <DashboardLayout
      title="Profile, Privacy & Account Settings"
      subtitle="Manage your farm profile, language, image consent controls, and data privacy"
    >
      {!user ? (
        <div className="max-w-lg bg-white border border-stone-200 rounded-xl p-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#111C15]">Sign In to Your AgroPulse Account</h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Sign in with Google to sync crop scan history across devices, submit disease reports to extension officers, and join farmer community discussions.
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#14532D] text-white text-sm font-semibold cursor-pointer"
          >
            <LogIn className="w-4 h-4" /> Sign in with Google
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSave} className="lg:col-span-8 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111C15]">Farmer Profile</h2>
                <p className="text-xs text-stone-500">
                  Account Role: <strong className="capitalize text-[#14532D]">{role.replace('_', ' ')}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold text-[#111C15] mb-1">
                  Display Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="prof-state" className="block text-xs font-semibold text-[#111C15] mb-1">
                  State / Agricultural Zone
                </label>
                <select
                  id="prof-state"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  {NIGERIA_LOCATIONS.map((l) => (
                    <option key={l.state} value={l.state}>
                      {l.state} ({l.region})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-lang" className="block text-xs font-semibold text-[#111C15] mb-1">
                  Preferred Language
                </label>
                <select
                  id="prof-lang"
                  value={prefLang}
                  onChange={(e) => setPrefLang(e.target.value as SupportedLanguage)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-size" className="block text-xs font-semibold text-[#111C15] mb-1">
                  Estimated Farm Size (Hectares)
                </label>
                <input
                  id="prof-size"
                  type="number"
                  min={0}
                  step="0.1"
                  value={farmSize}
                  onChange={(e) => setFarmSize(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#111C15] mb-2">Primary Crops Grown (up to 10)</p>
              <div className="flex flex-wrap gap-2">
                {PRIORITY_CROP_NAMES.map((crop) => {
                  const selected = selectedCrops.includes(crop);
                  return (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => toggleCrop(crop)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        selected
                          ? 'bg-[#14532D] text-white border-[#14532D]'
                          : 'bg-white text-stone-700 border-stone-200'
                      }`}
                    >
                      {crop}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Strictly Isolated PII & Consent */}
            <div className="pt-4 border-t border-stone-100 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#111C15] flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-[#14532D]" />
                Private Contact &amp; Image Consent Controls
              </h3>
              <p className="text-xs text-stone-500">
                Email ({user.email}) and optional phone number are stored in a strictly owner-only subcollection and never shown in community posts or disease maps.
              </p>

              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#111C15] mb-1">
                  Phone Number (Optional, private)
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234..."
                  className="w-full max-w-xs rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentRetention}
                  onChange={(e) => setConsentRetention(e.target.checked)}
                  className="mt-0.5 accent-[#14532D]"
                />
                <span>Allow saving compressed leaf thumbnails inside my private scan history by default.</span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentTraining}
                  onChange={(e) => setConsentTraining(e.target.checked)}
                  className="mt-0.5 accent-[#14532D]"
                />
                <span>Opt in to future anonymized agricultural research datasets (never enabled without consent).</span>
              </label>
            </div>

            {savedMsg && (
              <div className="p-3 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-xs text-[#14532D] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>{savedMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </form>

          <div className="lg:col-span-4 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#111C15]">Data &amp; Privacy Actions</h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              You have full control over your diagnostic history and personal account records.
            </p>
            <button
              type="button"
              onClick={handleRequestDeletion}
              disabled={Boolean(privateInfo?.deletionRequested)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {privateInfo?.deletionRequested ? 'Deletion Request Logged' : 'Request Account Data Deletion'}
            </button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
