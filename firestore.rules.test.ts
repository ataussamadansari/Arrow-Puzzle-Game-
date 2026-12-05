/**
 * Phase 0 Security Specification Test Suite for Arrow Escape Firestore Rules.
 * Verifies all 12 adversarial payloads from security_spec.md are rejected by firestore.rules.
 */

export interface RuleTestCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_TESTS: RuleTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on private user doc',
    path: '/users/user_1',
    operation: 'get',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user read on private user doc',
    path: '/users/user_2',
    operation: 'get',
    auth: { uid: 'user_1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email write rejected',
    path: '/leaderboard/user_1',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: false },
    payload: { uid: 'user_1', playerName: 'Tester' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity spoofing in uid field',
    path: '/leaderboard/user_1',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    payload: { uid: 'user_2', playerName: 'Spoof' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow ghost field injection',
    path: '/leaderboard/user_1',
    operation: 'update',
    auth: { uid: 'user_1', email_verified: true },
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client timestamp forgery on create',
    path: '/leaderboard/user_1',
    operation: 'create',
    auth: { uid: 'user_1', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable createdAt tampering on update',
    path: '/leaderboard/user_1',
    operation: 'update',
    auth: { uid: 'user_1', email_verified: true },
    payload: { createdAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID poisoning with invalid characters',
    path: '/users/bad$id..hack',
    operation: 'create',
    auth: { uid: 'bad$id..hack', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Player name exceeds 20 char limit',
    path: '/leaderboard/user_1',
    operation: 'update',
    auth: { uid: 'user_1', email_verified: true },
    payload: { playerName: 'A'.repeat(100) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Invalid avatarId enum value',
    path: '/leaderboard/user_1',
    operation: 'update',
    auth: { uid: 'user_1', email_verified: true },
    payload: { avatarId: 'injected_avatar' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unlocked skins array overflow',
    path: '/users/user_1',
    operation: 'update',
    auth: { uid: 'user_1', email_verified: true },
    payload: { unlockedSkins: ['cyan', 'bad_skin', 'x', 'y', 'z', 'a', 'b'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Negative or type-poisoned totalStars',
    path: '/leaderboard/user_1',
    operation: 'update',
    auth: { uid: 'user_1', email_verified: true },
    payload: { totalStars: -50 },
    expected: 'PERMISSION_DENIED',
  },
];
