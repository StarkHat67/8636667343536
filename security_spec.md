# Security Specification (Payload-First TDD) — Brasa & Brito

## 1. Data Invariants
1. **Identity Integrity**: An order, review, or user profile update from a customer can only be authored for `request.auth.uid` with a verified email (`request.auth.token.email_verified == true`).
2. **No Self-Assigned Roles**: Customers creating `/users/{userId}` MUST have `role == 'customer'` and cannot elevate themselves to `'admin'`.
3. **PII Isolation**: Customer addresses, emails, and order details in `/orders` and `/users/{uid}/private/*` are strictly readable only by the owner (`userId == request.auth.uid`) or an authorized Admin.
4. **Terminal State Locking**: Once an order reaches `delivered` or `cancelled`, customers cannot revert or alter its `status`, `total`, or `paymentStatus`. Only the customer marking `reviewed: true` (when submitting a review) or an Admin can update it.
5. **Verified Post-Sale Reviews**: A review in `/reviews/{reviewId}` can only be created for an order that belongs to `request.auth.uid` and has `status == 'delivered'`.
6. **Bounded Stock Decrement**: Customers placing an order may decrement product `stock` by a positive bounded delta without ever increasing stock or changing product prices.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Order Write**: Creating `/orders/ord_1` without `request.auth`.
2. **Identity Spoofing on Order**: Creating `/orders/ord_2` with `userId: "other_uid"`.
3. **Self-Admin Escalation**: Creating `/users/{uid}` with `role: "admin"`.
4. **Shadow Field Injection on Order**: Creating `/orders/ord_3` with an extra undeclared field `isFree: true`.
5. **Status Shortcutting on Order Create**: Creating `/orders/ord_4` with `status: "delivered"` instead of `"received"`.
6. **Cross-User Order Read / List Scraping**: Non-admin user listing `/orders` without filtering `userId == request.auth.uid` or reading another user's `/orders/{id}`.
7. **Terminal State Tampering**: Customer updating an already `delivered` order back to `status: "preparing"`.
8. **Fake Review Injection**: Creating `/reviews/rev_1` referencing a non-existent or `preparing` order, or another user's order.
9. **Price Manipulation by Customer**: Non-admin user updating `price` on `/products/{productId}`.
10. **Stock Inflation by Customer**: Non-admin user updating `stock` on `/products/{productId}` to a higher value than `existing().stock`.
11. **PII Leak Attempt**: Non-admin user reading `/users/{otherUid}/private/info`.
12. **ID Poisoning / Resource Exhaustion**: Writing to `/orders/{150_char_invalid_id}` or injecting a >500 char `comment` in `/reviews`.
