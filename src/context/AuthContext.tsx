import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  getPendingSyncItems,
  removePendingSyncItem,
  saveScanOffline,
} from '../lib/offlineDb';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type {
  DiseaseReportRecord,
  ScanRecord,
  UserPrivateInfo,
  UserPublicProfile,
  UserRoleType,
} from '../types';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  role: UserRoleType;
  profile: UserPublicProfile | null;
  privateInfo: UserPrivateInfo | null;
  pendingSyncCount: number;
  isSyncing: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  syncNow: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<UserRoleType>('farmer');
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const isOnline = useOnlineStatus();

  const refreshPendingCount = useCallback(async () => {
    try {
      const items = await getPendingSyncItems();
      setPendingSyncCount(items.length);
    } catch {
      setPendingSyncCount(0);
    }
  }, []);

  const ensureUserRecords = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const isBootstrapAdmin =
      Boolean(firebaseUser.emailVerified) &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    // 1. Ensure public profile (no PII)
    const userRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const newProfile = {
          uid,
          displayName: firebaseUser.displayName?.slice(0, 100) || 'AgroPulse Farmer',
          preferredLanguage: 'en',
          primaryCrops: ['Cassava', 'Maize'],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        setProfile({
          uid,
          displayName: newProfile.displayName,
          preferredLanguage: 'en',
          primaryCrops: ['Cassava', 'Maize'],
        });
      } else {
        const d = snap.data();
        setProfile({
          uid,
          displayName: d.displayName || 'AgroPulse Farmer',
          state: d.state,
          region: d.region,
          preferredLanguage: d.preferredLanguage || 'en',
          primaryCrops: d.primaryCrops || [],
          farmSizeHectares: d.farmSizeHectares,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }

    // 2. Ensure private PII & consent document
    const privRef = doc(db, 'users', uid, 'private', 'info');
    try {
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists()) {
        const privPayload = {
          uid,
          email: firebaseUser.email || '',
          consentImageRetention: false,
          consentModelTraining: false,
          deletionRequested: false,
          updatedAt: serverTimestamp(),
        };
        await setDoc(privRef, privPayload);
        setPrivateInfo({
          uid,
          email: firebaseUser.email || '',
          consentImageRetention: false,
          consentModelTraining: false,
          deletionRequested: false,
        });
      } else {
        const d = privSnap.data();
        setPrivateInfo({
          uid,
          email: d.email,
          phone: d.phone,
          consentImageRetention: Boolean(d.consentImageRetention),
          consentModelTraining: Boolean(d.consentModelTraining),
          deletionRequested: Boolean(d.deletionRequested),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}/private/info`);
    }

    // 3. Ensure user_roles document
    const roleRef = doc(db, 'user_roles', uid);
    try {
      const roleSnap = await getDoc(roleRef);
      if (!roleSnap.exists()) {
        const assignedRole: UserRoleType = isBootstrapAdmin ? 'admin' : 'farmer';
        await setDoc(roleRef, {
          uid,
          role: assignedRole,
          assignedBy: isBootstrapAdmin ? 'bootstrap' : uid,
          updatedAt: serverTimestamp(),
        });
        setRole(assignedRole);
      } else {
        const dbRole = roleSnap.data().role as UserRoleType;
        setRole(isBootstrapAdmin ? 'admin' : dbRole || 'farmer');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `user_roles/${uid}`);
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!isOnline || !auth.currentUser || !auth.currentUser.emailVerified) {
      await refreshPendingCount();
      return;
    }
    const items = await getPendingSyncItems();
    if (items.length === 0) {
      setPendingSyncCount(0);
      return;
    }

    setIsSyncing(true);
    try {
      for (const item of items) {
        if (item.kind === 'scan') {
          const scan = item.payload as ScanRecord;
          if (scan.userId !== auth.currentUser.uid) continue;
          const scanRef = doc(db, 'scan_history', scan.id);
          await setDoc(scanRef, {
            id: scan.id,
            userId: auth.currentUser.uid,
            cropName: scan.cropName.slice(0, 80),
            plantDetected: (scan.plantDetected || scan.cropName).slice(0, 100),
            condition: scan.condition.slice(0, 160),
            confidence: typeof scan.confidence === 'number' ? scan.confidence : 0,
            imageQuality: (scan.imageQuality || 'Good').slice(0, 40),
            severity: scan.severity,
            symptoms: (scan.symptoms || []).slice(0, 12),
            possibleCauses: (scan.possibleCauses || []).slice(0, 12),
            recommendedActions: (scan.recommendedActions || []).slice(0, 15),
            preventionTips: (scan.preventionTips || []).slice(0, 15),
            limitations: (scan.limitations || []).slice(0, 10),
            requiresExpertReview: Boolean(scan.requiresExpertReview),
            imageConsentSaved: Boolean(scan.imageConsentSaved),
            ...(scan.imageConsentSaved && scan.imagePreviewDataUrl && scan.imagePreviewDataUrl.length <= 190000
              ? { imagePreviewDataUrl: scan.imagePreviewDataUrl }
              : {}),
            ...(scan.notes ? { notes: scan.notes.slice(0, 2000) } : {}),
            syncStatus: 'synced',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await saveScanOffline({ ...scan, syncStatus: 'synced' });
          await removePendingSyncItem(item.id);
        } else if (item.kind === 'report') {
          const report = item.payload as DiseaseReportRecord;
          if (report.reporterId !== auth.currentUser.uid) continue;
          const reportRef = doc(db, 'disease_reports', report.id);
          await setDoc(reportRef, {
            id: report.id,
            reporterId: auth.currentUser.uid,
            reporterName: report.reporterName.slice(0, 100),
            crop: report.crop.slice(0, 80),
            condition: report.condition.slice(0, 140),
            severity: report.severity,
            state: report.state.slice(0, 80),
            ...(report.region ? { region: report.region.slice(0, 80) } : {}),
            symptomsObserved: report.symptomsObserved.slice(0, 2000),
            ...(report.notes ? { notes: report.notes.slice(0, 2000) } : {}),
            status: 'submitted',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await removePendingSyncItem(item.id);
        }
      }
    } catch (err) {
      console.error('Background sync error:', err);
    } finally {
      setIsSyncing(false);
      await refreshPendingCount();
    }
  }, [isOnline, refreshPendingCount]);

  useEffect(() => {
    testFirestoreConnection();
    refreshPendingCount();
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);
      if (firebaseUser) {
        try {
          await ensureUserRecords(firebaseUser);
        } catch (err) {
          console.error('Profile initialization error:', err);
        }
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setRole('farmer');
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [ensureUserRecords, refreshPendingCount]);

  useEffect(() => {
    if (isOnline && authReady && user) {
      syncNow();
    }
  }, [isOnline, authReady, user, syncNow]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
      throw err;
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
    setPrivateInfo(null);
    setRole('farmer');
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await ensureUserRecords(auth.currentUser);
    }
    await refreshPendingCount();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        role,
        profile,
        privateInfo,
        pendingSyncCount,
        isSyncing,
        authError,
        signInWithGoogle,
        signOut,
        refreshProfile,
        syncNow,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
