# Sindbad Security Specification

## 1. Data Invariants
- All user settings (`telegram`, `agency`) and `posts` are strictly private to the authenticated owner (`request.auth.uid == userId`) with a verified email (`request.auth.token.email_verified == true`).
- `userId` and `createdAt` are immutable once written.
- `createdAt` and `updatedAt` must equal `request.time`.
- Document IDs (`userId`, `postId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
- Once a `ChannelPost` reaches `status == 'sent'`, its content and status are locked against mutation.
- `AgencyProfile.services` is bounded to at most 15 strings of up to 80 characters each.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated write to `/users/u1/settings/telegram`.
2. Unverified email (`email_verified: false`) attempting write to `/users/u1/settings/agency`.
3. Cross-user read (`u2` reading `/users/u1/settings/telegram` containing botToken).
4. Cross-user list on `/users/u1/posts` by `u2`.
5. Identity spoofing: `u1` writing `userId: "u2"` inside `/users/u1/posts/p1`.
6. Ghost/shadow field injection: adding `isAdmin: true` to `TelegramSettings`.
7. Oversized ID poisoning: `postId` with 200+ characters or invalid `/` characters.
8. Oversized string poisoning: `caption` exceeding 4096 characters.
9. Client timestamp spoofing: setting `createdAt` to a client Date instead of `request.time`.
10. Immutable field tampering: changing `createdAt` or `userId` on `ChannelPost` update.
11. Terminal state tampering: updating a `ChannelPost` after `status == 'sent'`.
12. Unbounded array injection: `AgencyProfile.services` with 20 items or non-string first element.
