# Arrow Escape Firestore Security Specification

## Data Invariants
1. **Strict Ownership (`/users/{userId}`)**: A player's cloud save document contains private state and can only be read (`get`), created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId` and `incoming().uid == request.auth.uid`. Listing or deleting `/users` is forbidden.
2. **PII-Free Public Leaderboard (`/leaderboard/{userId}`)**: Leaderboard documents never contain email addresses, phone numbers, or sensitive fields. Signed-in users may `get` or `list` entries where `resource.data.totalStars >= 0` (bounded queries). Only the verified owner (`request.auth.uid == userId`) can create or update their own leaderboard document.
3. **Immutability & Server Timestamps**: `uid` and `createdAt` are immutable after document creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **Strict Key & Size Enforcement**: Every string, array, integer, and map field enforces explicit type checks, enum allowlists, and strict upper bounds to prevent shadow fields and resource exhaustion.

## Dirty Dozen Adversarial Payloads
1. **Unauthenticated Read on `/users/u1`**: No `request.auth` -> `PERMISSION_DENIED`.
2. **Cross-User Read on `/users/otherUid`**: Signed in as `u1` reading `/users/u2` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: `email_verified: false` creating `/users/u1` -> `PERMISSION_DENIED`.
4. **Identity Spoofing**: Signed in as `u1`, writing `/leaderboard/u1` with `uid: "u2"` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Updating `/leaderboard/u1` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Creating `/users/u1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
7. **Immutable Field Tampering**: Updating `/leaderboard/u1` and modifying `createdAt` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating `/users/` with a 200-char or invalid-char document ID -> `PERMISSION_DENIED`.
9. **String Overflow**: Updating `playerName` with a 500-char string (`> 20`) -> `PERMISSION_DENIED`.
10. **Enum Violation**: Setting `avatarId: "hacked_avatar"` or `arrowTheme: "invalid"` -> `PERMISSION_DENIED`.
11. **Array Poisoning**: Sending `unlockedSkins` with 10 items or unauthorized values -> `PERMISSION_DENIED`.
12. **Score Overflow / Type Poisoning**: Updating `totalStars: "999999"` or `totalStars: -50` or `highestLevel: 9999999` -> `PERMISSION_DENIED`.
