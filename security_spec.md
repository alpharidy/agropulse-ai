# AgroPulse Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Owner & PII Isolation**: `users/{userId}/private/{docId}` contains email, phone, and privacy consent preferences and is readable/writable strictly by `userId == request.auth.uid` or verified Admin. Public `users/{userId}` omits all PII.
2. **No Self-Assigned Privileged Roles**: Users creating `user_roles/{userId}` can only assign `role: "farmer"`. Elevating to `"extension_officer"` or `"admin"` requires a verified Admin.
3. **Immutable Ownership & Server Timestamps**: `ownerId`, `userId`, `reporterId`, `authorId`, and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Relational Integrity on Comments**: Creating a `community_comments/{commentId}` document requires `exists(/databases/$(database)/documents/community_posts/$(incoming().postId))`.
5. **Terminal State Lock on Disease Reports**: Once `disease_reports/{reportId}.status == "resolved"`, non-admin updates are blocked. Farmers can only edit `notes`/`symptomsObserved` while `status == "submitted"`.
6. **Admin-Only Catalogs & Integrations**: `crops`, `treatments`, `agricultural_guides`, `market_prices`, and `integration_settings` can only be mutated by verified Admins.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on Role Creation**: Farmer attempts `setDoc(doc(db, 'user_roles', uid), { uid, role: 'admin', updatedAt: serverTimestamp() })` -> **PERMISSION_DENIED**.
2. **Shadow Field Injection on Profile**: User sends `{ uid, displayName: 'Ada', preferredLanguage: 'en', isAdmin: true, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }` -> **PERMISSION_DENIED** (`hasOnly` rejects `isAdmin`).
3. **PII Cross-Read**: User B attempts `getDoc(doc(db, 'users', userA, 'private', 'info'))` -> **PERMISSION_DENIED**.
4. **Scan History Identity Spoofing**: User B creates `scan_history/{id}` with `userId: userA` -> **PERMISSION_DENIED**.
5. **Blanket Scan Scraping**: User B runs `getDocs(collection(db, 'scan_history'))` without `where('userId', '==', userB)` -> **PERMISSION_DENIED**.
6. **ID Poisoning**: Attacker writes to `farms/` with a 200-char ID or invalid characters (`../admin`) -> **PERMISSION_DENIED** (`isValidId` fails).
7. **Orphaned Comment**: User creates `community_comments/{id}` pointing to non-existent `postId: 'ghost_999'` -> **PERMISSION_DENIED**.
8. **Farmer Self-Verifying Disease Report**: Farmer creates `disease_reports/{id}` with `status: 'verified'` -> **PERMISSION_DENIED** (must start as `'submitted'`).
9. **Farmer Updating Officer Notes**: Farmer updates `disease_reports/{id}` changing `officerNotes` or `status` -> **PERMISSION_DENIED**.
10. **Post-Resolution Tampering**: Officer attempts to modify a `disease_reports/{id}` already in `'resolved'` state -> **PERMISSION_DENIED**.
11. **Timestamp Forgery**: User submits `createdAt` with a client backdated timestamp instead of `request.time` -> **PERMISSION_DENIED**.
12. **Unverified Admin Email Spoof**: Request has admin email string in token but `email_verified: false` -> **PERMISSION_DENIED**.
