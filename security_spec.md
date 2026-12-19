# Security Specification — HBD MY QUEEN (ASMAT)

## 1. Data Invariants
- `/siteContent/main` is readable publicly (so ASMAT experiences the surprise without signing in) and writable exclusively by verified administrators.
- `/memories/{memoryId}` is readable publicly (bounded queries only) and created, updated, or deleted exclusively by verified administrators. Every `imageUrl` must begin with `https://` or `/src/assets/`.
- `/ratings/{ratingId}` allows public creation ONLY with valid star integer (`1..5`), feedback string (`<= 1500`), exact server timestamp `createdAt == request.time`, and zero extra fields. Reading, listing, updating, and deleting ratings is restricted exclusively to verified administrators.
- `/visitEvents/{eventId}` allows public creation ONLY with `device` in `['mobile','tablet','desktop']`, boolean `isPreview`, exact server timestamp `visitedAt == request.time`, and zero extra fields. Reading, listing, updating, and deleting is restricted exclusively to verified administrators.
- `/admins/{uid}` is readable and writable exclusively by verified administrators. No client can self-assign admin privileges.

## 2. The "Dirty Dozen" Attack Payloads (All Rejected by Rules)
1. **Unauthenticated `siteContent/main` write** -> `PERMISSION_DENIED`.
2. **Non-admin verified user updating `exp04LetterBody`** -> `PERMISSION_DENIED`.
3. **Admin email spoof with `email_verified: false`** -> `PERMISSION_DENIED`.
4. **Shadow field injection on `/ratings` (`{ stars: 5, feedback: "hi", isAdmin: true, createdAt: serverTimestamp() }`)** -> `PERMISSION_DENIED`.
5. **Out-of-range star rating (`stars: 9` or `stars: 0` or `stars: "5"`)** -> `PERMISSION_DENIED`.
6. **Oversized feedback string (`feedback.length > 1500`)** -> `PERMISSION_DENIED`.
7. **Forged timestamp on `/ratings` (`createdAt` != `request.time`)** -> `PERMISSION_DENIED`.
8. **Public `list` or `get` on `/ratings`** -> `PERMISSION_DENIED`.
9. **Public `list` or `get` on `/visitEvents`** -> `PERMISSION_DENIED`.
10. **Invalid `imageUrl` protocol (`javascript:alert(1)`) on `/memories`** -> `PERMISSION_DENIED`.
11. **Malformed/poisoned document ID (`id.length > 128` or special chars)** -> `PERMISSION_DENIED`.
12. **Self-promotion write to `/admins/{myUid}` by non-admin** -> `PERMISSION_DENIED`.

## 3. Relationship Map
- Bootstrapped Admin: verified Google email `btecheditor1@gmail.com`.
- Additional Admins: UID present in `/admins/{uid}` (managed strictly by existing verified admins).
- Public Recipient (ASMAT): read-only access to `/siteContent/main` and `/memories`, write-once create access to `/ratings` and `/visitEvents`.
