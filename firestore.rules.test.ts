/**
 * Firestore Security Rules Verification Suite (Dirty Dozen Adversarial Matrix)
 * Verifies all 12 adversarial payloads defined in security_spec.md against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  payloadSummary: string;
  ruleInvariant: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Privilege Escalation on Role Creation',
    collection: 'user_roles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ uid: callerUid, role: "admin", updatedAt: serverTimestamp() }',
    ruleInvariant: 'isOwner(userId) && incoming().role == "farmer"',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ uid, displayName: "Ada", preferredLanguage: "en", isAdmin: true }',
    ruleInvariant: 'data.keys().hasOnly([...]) rejects undeclared shadow keys',
  },
  {
    id: 3,
    name: 'PII Cross-Read on Private Subcollection',
    collection: 'users/{userA}/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'User B reads users/userA/private/info',
    ruleInvariant: 'isOwner(userId) || isAdmin()',
  },
  {
    id: 4,
    name: 'Scan History Identity Spoofing',
    collection: 'scan_history',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ id: "scan_1", userId: "userA", cropName: "Cassava", ... } by User B',
    ruleInvariant: 'incoming().userId == request.auth.uid',
  },
  {
    id: 5,
    name: 'Blanket Scan Scraping',
    collection: 'scan_history',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'getDocs(collection(db, "scan_history")) without userId filter',
    ruleInvariant: 'resource.data.userId == request.auth.uid || isAdmin()',
  },
  {
    id: 6,
    name: 'Path Variable ID Poisoning',
    collection: 'farms',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Document ID exceeding 128 chars or containing "../"',
    ruleInvariant: 'isValidId(farmId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars',
  },
  {
    id: 7,
    name: 'Orphaned Community Comment',
    collection: 'community_comments',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ id: "c1", postId: "nonexistent_post", body: "Hello" }',
    ruleInvariant: 'exists(/databases/$(database)/documents/community_posts/$(incoming().postId))',
  },
  {
    id: 8,
    name: 'Farmer Self-Verifying Disease Report',
    collection: 'disease_reports',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ id: "r1", reporterId: callerUid, status: "verified" }',
    ruleInvariant: 'incoming().status == "submitted"',
  },
  {
    id: 9,
    name: 'Farmer Modifying Officer Fields',
    collection: 'disease_reports',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Farmer updates officerNotes or status on existing report',
    ruleInvariant: 'affectedKeys().hasOnly(["symptomsObserved", "notes", "updatedAt"])',
  },
  {
    id: 10,
    name: 'Post-Resolution Tampering',
    collection: 'disease_reports',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Officer updates report when existing().status == "resolved"',
    ruleInvariant: 'existing().status != "resolved"',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    collection: 'scan_history',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: '{ createdAt: new Date("2020-01-01"), updatedAt: new Date("2020-01-01") }',
    ruleInvariant: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 12,
    name: 'Unverified Admin Email Spoof',
    collection: 'crops',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Token has admin email string with email_verified == false',
    ruleInvariant: 'isVerifiedUser() requires request.auth.token.email_verified == true',
  },
];
