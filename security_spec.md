# Security Specification — Bob Firestore Rules

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
2. A `ChatThread` at `/chats/{chatId}` can only be read, listed, created, updated, or deleted by its verified `ownerId`.
3. A `ChatMessage` at `/chats/{chatId}/messages/{messageId}` cannot exist without a valid parent `ChatThread` at `/chats/{chatId}` owned by `request.auth.uid` (Master Gate check via `get()`).
4. All IDs (`userId`, `chatId`, `messageId`) must match `^[a-zA-Z0-9_-]+$` and be at most 128 characters.
5. All `createdAt` and `updatedAt` timestamps must equal `request.time`; `createdAt`, `ownerId`, `userId`, `chatId`, and `messageId` are immutable on update.
6. Every write enforces strict allowed/required keys (no shadow fields) and strict size bounds on every string and array.
7. List queries on `/chats` and `/chats/{chatId}/messages` strictly enforce `resource.data.ownerId == request.auth.uid` at the rule layer.
8. Unverified email tokens (`request.auth.token.email_verified != true`) are denied all writes and private reads.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read on `/users/{uid}`**: No `request.auth` → `PERMISSION_DENIED`.
2. **Cross-user read on `/users/{otherUid}`**: `auth.uid != otherUid` → `PERMISSION_DENIED`.
3. **Shadow field on profile create**: `{ ..., isAdmin: true }` → rejected by `hasOnly(...)`.
4. **Spoofed ownerId on chat create**: `{ ownerId: "victim", ... }` → rejected by `ownerId == request.auth.uid`.
5. **Unverified email chat create**: `token.email_verified == false` → `PERMISSION_DENIED`.
6. **Oversized chat ID poisoning**: `/chats/${'a'.repeat(300)}` → rejected by `isValidId()`.
7. **Forged client timestamp**: `createdAt: new Date(0)` → rejected by `createdAt == request.time`.
8. **Immutable ownerId reassignment on update**: `{ ownerId: "attacker" }` → rejected by `affectedKeys().hasOnly(...)` and immutability check.
9. **Orphaned message create without parent chat**: `/chats/nonexistent/messages/m1` → rejected by parent `exists`/`get` Master Gate.
10. **Cross-user message write inside another user's chat**: parent `ownerId != auth.uid` → `PERMISSION_DENIED`.
11. **Oversized message text (1MB Denial of Wallet)**: `text: 'x'.repeat(20000)` → rejected by `text.size() <= 16000`.
12. **Unbounded array / wrong element type**: `attachmentNames: [123, 456, 789, 101]` → rejected by `.size() <= 3` and `[0] is string`.
