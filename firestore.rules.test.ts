/**
 * Security Rules Specification Matrix for Panchayat Issues.
 * Documents the 12 Dirty Dozen adversarial payloads and verifies expected rule outcomes.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  actor: 'citizen' | 'blocked_citizen' | 'other_panchayat_official' | 'panchayat_official';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_SECURITY_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoof on Issue Create',
    collection: '/issues/issue_1',
    operation: 'create',
    actor: 'citizen',
    payload: { reporterUid: 'victim_uid', panchayatId: 'hesaraghatta-gp', status: 'open', supportCount: 1 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Issue Create',
    collection: '/issues/issue_2',
    operation: 'create',
    actor: 'citizen',
    payload: { panchayatId: 'hesaraghatta-gp', isVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Client Timestamp Tampering',
    collection: '/issues/issue_3',
    operation: 'create',
    actor: 'citizen',
    payload: { createdAt: '2020-01-01T00:00:00Z', panchayatId: 'hesaraghatta-gp' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Status Shortcutting on Create',
    collection: '/issues/issue_4',
    operation: 'create',
    actor: 'citizen',
    payload: { status: 'closed', supportCount: 99, panchayatId: 'hesaraghatta-gp' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Blocked Device Bypass',
    collection: '/issues/issue_5',
    operation: 'create',
    actor: 'blocked_citizen',
    payload: { panchayatId: 'hesaraghatta-gp', status: 'open', supportCount: 1 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Citizen Self-Unblock Attack',
    collection: '/devices/citizen_uid',
    operation: 'update',
    actor: 'blocked_citizen',
    payload: { blocked: false },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Self-Assigned Official Role',
    collection: '/officials/citizen_uid',
    operation: 'create',
    actor: 'citizen',
    payload: { uid: 'citizen_uid', panchayatId: 'hesaraghatta-gp', role: 'official' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Cross-Panchayat Official Mutation',
    collection: '/issues/kanakapura_issue_1',
    operation: 'update',
    actor: 'other_panchayat_official',
    payload: { status: 'closed', closingNote: 'Fixed street light completely.' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Short Closing Note Validation',
    collection: '/issues/issue_9',
    operation: 'update',
    actor: 'panchayat_official',
    payload: { status: 'closed', closingNote: 'Done' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-Atomic Support Count Bump',
    collection: '/issues/issue_10',
    operation: 'update',
    actor: 'citizen',
    payload: { supportCount: 2 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Support Count Inflation (+5)',
    collection: '/issues/issue_11',
    operation: 'update',
    actor: 'citizen',
    payload: { supportCount: 6 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Hidden Issue Read by Non-Owner Citizen',
    collection: '/issues/hidden_issue_12',
    operation: 'get',
    actor: 'citizen',
    payload: { hidden: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
