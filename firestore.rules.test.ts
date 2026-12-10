/**
 * Security Rules Verification Suite (Payload-First TDD Spec)
 * Verifies all Dirty Dozen payloads against firestore.rules invariants.
 */

export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated telegram settings write', path: '/users/u1/settings/telegram', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email write', path: '/users/u1/settings/agency', auth: { uid: 'u1', token: { email_verified: false } }, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII/token read', path: '/users/u1/settings/telegram', auth: { uid: 'u2', token: { email_verified: true } }, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user post list', path: '/users/u1/posts', auth: { uid: 'u2', token: { email_verified: true } }, expected: 'PERMISSION_DENIED' },
  { name: 'Identity spoofing userId mismatch', path: '/users/u1/posts/p1', payload: { userId: 'u2' }, expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection (isAdmin)', path: '/users/u1/settings/telegram', payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'ID poisoning (>128 chars)', path: `/users/u1/posts/${'a'.repeat(130)}`, expected: 'PERMISSION_DENIED' },
  { name: 'Oversized caption (>4096 chars)', path: '/users/u1/posts/p1', payload: { caption: 'x'.repeat(5000) }, expected: 'PERMISSION_DENIED' },
  { name: 'Client timestamp spoofing', path: '/users/u1/posts/p1', payload: { createdAt: '2026-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { name: 'Immutable createdAt tampering', path: '/users/u1/posts/p1', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Terminal sent state mutation', path: '/users/u1/posts/sent1', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'Unbounded services array (>15)', path: '/users/u1/settings/agency', payload: { services: new Array(20).fill('Tour') }, expected: 'PERMISSION_DENIED' },
];
