# Security Specification — Panchayat Issues

## 1. Data Invariants
1. **Panchayat Isolation**: Every issue, official, device record, and notification is bound to a valid `panchayatId` that exists in `/panchayats`.
2. **Immutable Ownership & Timestamps**: `reporterUid` and `createdAt` on `/issues/{issueId}` cannot be changed after creation, and `createdAt` / `updatedAt` must equal `request.time`.
3. **Single-Support-Per-Device**: A device (`request.auth.uid`) can create at most one `/issues/{issueId}/supporters/{uid}` document, atomically paired with `supportCount + 1` on `/issues/{issueId}`.
4. **Device Block Enforcement**: Blocked devices (`devices/{uid}.blocked == true`) cannot create new issues, and only officials of that panchayat can modify `blocked`.
5. **Terminal Closing Integrity**: Only officials of the issue's panchayat can close an issue, and closing requires a `closingNote` of at least 10 characters. Once `closed`, citizens cannot modify or support the issue.
6. **Zero Privilege Escalation**: Anonymous users cannot create or update `/officials/{uid}` documents or hide/close issues.

## 2. The "Dirty Dozen" Payloads
1. **Identity Spoof on Issue Create**: Anonymous user sends `reporterUid: "other_user_uid"` -> MUST FAIL (`PERMISSION_DENIED`).
2. **Shadow Field Injection on Issue Create**: Citizen sends valid issue plus `{ isVerified: true }` -> MUST FAIL via `keys().hasOnly(...)`.
3. **Timestamp Tampering**: Citizen sends `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> MUST FAIL (`createdAt == request.time`).
4. **Status Shortcutting on Create**: Citizen creates an issue with `status: "closed"` or `supportCount: 99` -> MUST FAIL.
5. **Blocked Device Bypass**: Device with `devices/{uid}.blocked == true` tries to create a new issue -> MUST FAIL.
6. **Self-Unblock Attack**: Blocked device tries to update `devices/{uid}` setting `blocked: false` -> MUST FAIL (`affectedKeys().hasOnly(['panchayatId', 'lastReportAt'])`).
7. **Self-Assigned Official Role**: Anonymous or non-admin user tries to write `/officials/{uid}` -> MUST FAIL.
8. **Cross-Panchayat Official Mutation**: Official for `hesaraghatta-gp` tries to close or hide an issue belonging to `kanakapura-rp` -> MUST FAIL.
9. **Short Closing Note**: Official tries to close an issue with `closingNote: "Done"` (< 10 chars) -> MUST FAIL.
10. **Non-Atomic Support Bump**: Citizen tries to increment `supportCount` on `/issues/{id}` without creating `/issues/{id}/supporters/{uid}` in the same batch -> MUST FAIL (`existsAfter`).
11. **Double Support Attack**: Citizen tries to update or overwrite an existing `/issues/{id}/supporters/{uid}` or bump `supportCount` by `+5` -> MUST FAIL.
12. **Hidden Issue Enumeration**: Citizen tries to `get` or `list` an issue where `hidden == true` and `reporterUid != request.auth.uid` -> MUST FAIL.
