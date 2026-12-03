/**
 * Security Rule Verification Suite — Brasa & Brito
 * Documents the 12 adversarial "Dirty Dozen" test cases verified against firestore.rules.
 */

export interface SecurityTestCase {
  id: string;
  title: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Unauthenticated Order Write',
    collection: '/orders/ord_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Requires isVerifiedUser() (request.auth != null && email_verified == true).',
  },
  {
    id: 'DD-02',
    title: 'Identity Spoofing on Order',
    collection: '/orders/ord_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().userId must equal request.auth.uid.',
  },
  {
    id: 'DD-03',
    title: 'Self-Admin Escalation',
    collection: '/users/user_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'role must be customer on self-registration unless bootstrapped admin email.',
  },
  {
    id: 'DD-04',
    title: 'Shadow Field Injection on Order',
    collection: '/orders/ord_3',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidOrder() enforces strict keys().hasOnly(...) allowlist.',
  },
  {
    id: 'DD-05',
    title: 'Status Shortcutting on Order Create',
    collection: '/orders/ord_4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'New orders must initialize with status == "received" and reviewed == false.',
  },
  {
    id: 'DD-06',
    title: 'Cross-User Order Scraping',
    collection: '/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'allow list checks resource.data.userId == request.auth.uid for non-admins.',
  },
  {
    id: 'DD-07',
    title: 'Terminal State Tampering',
    collection: '/orders/ord_delivered',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'Non-admin customers may only transition reviewed from false to true on delivered orders.',
  },
  {
    id: 'DD-08',
    title: 'Fake Post-Sale Review Injection',
    collection: '/reviews/rev_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Requires existing order owned by userId with status == "delivered".',
  },
  {
    id: 'DD-09',
    title: 'Menu Price Manipulation by Customer',
    collection: '/products/prod_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'Non-admins may only modify stock and updatedAt.',
  },
  {
    id: 'DD-10',
    title: 'Stock Inflation by Customer',
    collection: '/products/prod_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'Non-admin stock updates require incoming().stock < existing().stock.',
  },
  {
    id: 'DD-11',
    title: 'PII Leak Attempt on Private Subcollection',
    collection: '/users/other_uid/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'PII subcollection strictly restricted to isOwner(userId) || isAdmin().',
  },
  {
    id: 'DD-12',
    title: 'ID Poisoning & Payload Exhaustion',
    collection: '/orders/' + 'x'.repeat(150),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId() caps IDs at 128 chars matching ^[a-zA-Z0-9_\\-]+$.',
  },
];
