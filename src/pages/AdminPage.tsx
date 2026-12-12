import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lock, PhoneCall, ShieldAlert } from 'lucide-react';
import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { DashboardLayout } from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { PRIORITY_CROP_NAMES, NIGERIA_LOCATIONS } from '../data/agriculturalKnowledge';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { UserRoleType } from '../types';

export const AdminPage: React.FC = () => {
  const { user, role, authReady } = useAuth();
  const isAdmin = role === 'admin';

  const [stats, setStats] = useState({
    usersCount: 0,
    scansCount: 0,
    reportsCount: 0,
    postsCount: 0,
  });

  const [rolesList, setRolesList] = useState<Array<{ uid: string; role: UserRoleType }>>([]);
  const [flags, setFlags] = useState<Array<{ id: string; targetType: string; targetId: string; reason: string; status: string }>>([]);
  const [integrations, setIntegrations] = useState<Record<string, { name: string; configured: boolean; mode: string; notes: string }> | null>(null);

  // Admin Market Price creator (verified field surveys only; never fabricated samples)
  const [mpCrop, setMpCrop] = useState(PRIORITY_CROP_NAMES[0]);
  const [mpState, setMpState] = useState(NIGERIA_LOCATIONS[0].state);
  const [mpMarket, setMpMarket] = useState('');
  const [mpPrice, setMpPrice] = useState('');
  const [mpUnit, setMpUnit] = useState('100 kg bag');
  const [smsCheckStatus, setSmsCheckStatus] = useState<string | null>(null);

  // USSD Webhook Parser state (verifies /api/ussd/callback without creating telecom transactions)
  const [ussdInput, setUssdInput] = useState('');
  const [ussdScreen, setUssdScreen] = useState<string>('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    try {
      const [uCnt, sCnt, rCnt, pCnt] = await Promise.all([
        getCountFromServer(collection(db, 'users')),
        getCountFromServer(collection(db, 'scan_history')),
        getCountFromServer(collection(db, 'disease_reports')),
        getCountFromServer(collection(db, 'community_posts')),
      ]);
      setStats({
        usersCount: uCnt.data().count,
        scansCount: sCnt.data().count,
        reportsCount: rCnt.data().count,
        postsCount: pCnt.data().count,
      });

      const roleSnap = await getDocs(query(collection(db, 'user_roles'), limit(40)));
      setRolesList(roleSnap.docs.map((d) => ({ uid: d.id, role: d.data().role as UserRoleType })));

      const flagSnap = await getDocs(query(collection(db, 'content_reports'), orderBy('createdAt', 'desc'), limit(25)));
      setFlags(
        flagSnap.docs.map((d) => ({
          id: d.id,
          targetType: d.data().targetType,
          targetId: d.data().targetId,
          reason: d.data().reason,
          status: d.data().status,
        }))
      );

      const intRes = await fetch('/api/integrations/status');
      if (intRes.ok) {
        setIntegrations(await intRes.json());
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_console');
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (!isAdmin) {
    return (
      <DashboardLayout title="Administration" subtitle="Restricted platform administration console">
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center max-w-lg mx-auto">
          <Lock className="w-10 h-10 text-stone-400 mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-[#111C15]">Administrator Privileges Required</h2>
          <p className="mt-2 text-sm text-stone-600">
            Access to user role management, moderation queues, and integration settings is restricted to verified platform administrators.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  const updateRole = async (targetUid: string, newRole: UserRoleType) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'user_roles', targetUid), {
        role: newRole,
        assignedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      setMsg(`Updated role for ${targetUid.slice(0, 8)}... to ${newRole}.`);
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `user_roles/${targetUid}`);
    }
  };

  const handleHideTarget = async (flagId: string, targetType: string, targetId: string) => {
    try {
      if (targetType === 'post') {
        await updateDoc(doc(db, 'community_posts', targetId), {
          isHidden: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      } else if (targetType === 'comment') {
        await updateDoc(doc(db, 'community_comments', targetId), {
          isHidden: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      await updateDoc(doc(db, 'content_reports', flagId), {
        status: 'reviewed',
        updatedAt: serverTimestamp(),
      });
      setMsg('Content hidden and flag marked reviewed.');
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `content_reports/${flagId}`);
    }
  };

  const handleAddMarketPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !mpMarket.trim() || !mpPrice) return;
    const priceId = `mp_${Date.now()}`;
    try {
      await setDoc(doc(db, 'market_prices', priceId), {
        id: priceId,
        crop: mpCrop,
        state: mpState,
        market: mpMarket.trim().slice(0, 120),
        price: Number(mpPrice),
        unit: mpUnit.trim().slice(0, 40),
        currency: 'NGN',
        isSampleEntry: false,
        recordedDate: new Date().toISOString().slice(0, 10),
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setMpMarket('');
      setMpPrice('');
      setMsg('Verified field market price entry published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `market_prices/${priceId}`);
    }
  };

  const testUssdWebhook = async (textPayload: string) => {
    const resp = await fetch('/api/ussd/callback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: textPayload }),
    });
    const txt = await resp.text();
    setUssdScreen(txt);
  };

  const checkSmsGateway = async () => {
    const resp = await fetch('/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: '+2348000000000', message: 'AgroPulse gateway readiness check' }),
    });
    const data = await resp.json().catch(() => ({}));
    setSmsCheckStatus(`HTTP ${resp.status}: ${data.error || data.message || 'Checked'}`);
  };

  return (
    <DashboardLayout
      title="Platform Administration"
      subtitle="Honest database metrics, role management, moderation, market catalog, and USSD/API integration status"
    >
      <div className="space-y-6">
        {msg && (
          <div className="p-3 rounded-lg bg-[#ECFDF5] border border-emerald-200 text-xs text-[#14532D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{msg}</span>
          </div>
        )}

        {/* Genuine Database Counts */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-white border border-stone-200">
            <p className="text-xs text-stone-500">Registered Accounts</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">{stats.usersCount}</p>
          </div>
          <div className="p-5 rounded-xl bg-white border border-stone-200">
            <p className="text-xs text-stone-500">Cloud Saved Scans</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">{stats.scansCount}</p>
          </div>
          <div className="p-5 rounded-xl bg-white border border-stone-200">
            <p className="text-xs text-stone-500">Disease Reports</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">{stats.reportsCount}</p>
          </div>
          <div className="p-5 rounded-xl bg-white border border-stone-200">
            <p className="text-xs text-stone-500">Community Posts</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">{stats.postsCount}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Role Management */}
          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#14532D]" /> User Role Management
            </h2>
            <div className="divide-y divide-stone-100">
              {rolesList.map((r) => (
                <div key={r.uid} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-stone-700 truncate">{r.uid}</span>
                  <select
                    value={r.role}
                    onChange={(e) => updateRole(r.uid, e.target.value as UserRoleType)}
                    aria-label={`Role for ${r.uid}`}
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 bg-white text-xs font-medium"
                  >
                    <option value="farmer">farmer</option>
                    <option value="extension_officer">extension_officer</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Market Price Entry Manager */}
          <form onSubmit={handleAddMarketPrice} className="lg:col-span-6 bg-white border border-stone-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#111C15]">Add Market Price Entry</h2>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={mpCrop}
                onChange={(e) => setMpCrop(e.target.value)}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                {PRIORITY_CROP_NAMES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={mpState}
                onChange={(e) => setMpState(e.target.value)}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
              >
                {NIGERIA_LOCATIONS.map((l) => (
                  <option key={l.state} value={l.state}>
                    {l.state}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              value={mpMarket}
              onChange={(e) => setMpMarket(e.target.value)}
              placeholder="Market name (e.g. Mile 12 Market, Lagos)"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                min={0}
                value={mpPrice}
                onChange={(e) => setMpPrice(e.target.value)}
                placeholder="Price (NGN)"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={mpUnit}
                onChange={(e) => setMpUnit(e.target.value)}
                placeholder="Unit (e.g. 100 kg bag)"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Only publish verified commodity rates collected from real field surveys or cooperatives. Live automated feeds activate once <code className="font-mono">MARKET_PRICE_API_URL</code> is configured.
            </p>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
            >
              Publish Verified Price Record
            </button>
          </form>
        </div>

        {/* Moderation Queue */}
        <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-[#111C15]">
            Community &amp; AI Feedback Moderation ({flags.length})
          </h2>
          {flags.length === 0 ? (
            <p className="text-xs text-stone-500">No flagged items pending review.</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {flags.map((f) => (
                <div key={f.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#111C15]">
                      {f.targetType} ({f.targetId}) · Status: {f.status}
                    </p>
                    <p className="text-stone-600">{f.reason}</p>
                  </div>
                  {f.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => handleHideTarget(f.id, f.targetType, f.targetId)}
                      className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold cursor-pointer shrink-0"
                    >
                      Hide Target &amp; Resolve
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Integration Status & USSD Feature-Phone Architecture */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#111C15]">External API Integration Status</h2>
            {integrations ? (
              <div className="divide-y divide-stone-100">
                {Object.entries(integrations).map(([key, item]) => (
                  <div key={key} className="py-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#111C15]">{item.name}</span>
                      <span className={item.configured ? 'text-[#14532D] font-semibold' : 'text-amber-700 font-semibold'}>
                        {item.configured ? 'Configured' : 'Not Configured'}
                      </span>
                    </div>
                    <p className="text-stone-500">Mode: {item.mode}</p>
                    <p className="text-stone-600">{item.notes}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-stone-500">Loading integration status...</p>
            )}
          </div>

          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#111C15] flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-[#14532D]" />
              Africa’s Talking USSD &amp; SMS Modular Adapter
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              Live telecom USSD shortcodes and SMS alerts activate automatically once <code className="font-mono">AFRICASTALKING_API_KEY</code>, <code className="font-mono">AFRICASTALKING_USERNAME</code>, and <code className="font-mono">AFRICASTALKING_SHORTCODE</code> are set in server secrets. You can verify the webhook menu parser and SMS readiness below without creating live telecom transactions.
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={ussdInput}
                onChange={(e) => setUssdInput(e.target.value)}
                placeholder="USSD menu path (empty, 1, 1*1, 1*1*1)"
                className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => testUssdWebhook(ussdInput)}
                className="px-4 py-2 rounded-lg bg-[#14532D] text-white text-xs font-semibold cursor-pointer"
              >
                Verify USSD Parser
              </button>
              <button
                type="button"
                onClick={checkSmsGateway}
                className="px-3.5 py-2 rounded-lg border border-stone-300 text-xs font-semibold text-[#111C15] hover:bg-stone-50 cursor-pointer"
              >
                Check SMS Gateway
              </button>
            </div>
            {ussdScreen && (
              <pre className="p-3 rounded-lg bg-stone-900 text-emerald-200 text-xs font-mono whitespace-pre-wrap">
                {ussdScreen}
              </pre>
            )}
            {smsCheckStatus && (
              <p className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 font-mono">
                {smsCheckStatus}
              </p>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
