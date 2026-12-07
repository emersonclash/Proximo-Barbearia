# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Admin Authority**: Only the bootstrapped shop owner (`emerson9762@gmail.com` with `email_verified == true`) or a UID registered in `/admins/{uid}` can modify `services`, `shopConfig`, `dateOverrides`, or advance/complete another user's appointment or queue ticket.
2. **PII Isolation**: Client PII (`clientPhone`, `clientEmail`, `clientName`) lives strictly in `/appointments/{appointmentId}`, which is readable ONLY by the owning `userId` or an Admin. Public slot availability is projected onto `/bookedSlots/{slotId}` with zero PII.
3. **Atomic Slot Locking**: Every created `/appointments/{appointmentId}` MUST atomically create `/bookedSlots/{slotId}` (`existsAfter`) and reference an existing active `/services/{serviceId}`. Double-booking an existing `slotId` fails because `bookedSlots` denies overwrites on existing docs.
4. **Immutable Ownership & Timestamps**: `userId`, `createdAt`, `slotId`, `date`, `time`, and `serviceId` on `appointments` cannot be mutated after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Terminal State Locking**: Once an appointment or queue ticket reaches `completed` or `cancelled`, non-admin clients cannot update it.
6. **Path & Size Hardening**: Every document ID matches `^[a-zA-Z0-9_\\-]+$` with length `<= 128`, and every string field has strict `.size()` bounds.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Appointment**: Creating an appointment with extra field `isVipFree: true` (fails `hasOnly`).
2. **Identity Spoofing on Appointment**: Creating an appointment with `userId: "victim-uid"` while signed in as `"attacker-uid"`.
3. **Unverified Email Write**: Creating an appointment when `request.auth.token.email_verified == false`.
4. **PII Blanket Read Attempt**: Signed-in non-admin listing `/appointments` without filtering `where("userId", "==", auth.uid)`.
5. **Orphaned Appointment Without Slot Lock**: Creating `/appointments/appt1` without atomically creating `/bookedSlots/{slotId}` in the same batch (`existsAfter` fails).
6. **Orphaned Appointment With Invalid Service**: Creating `/appointments/appt1` referencing a nonexistent `serviceId` (`exists` fails).
7. **Non-Admin Modifying Weekly Availability**: Regular client attempting to update `/shopConfig/availability` (`sunOpen: true`).
8. **Non-Admin Blocking a Holiday**: Regular client attempting to create `/dateOverrides/2026-12-25`.
9. **Self-Assigned Admin Escalation**: Regular client attempting to create `/admins/{myUid}`.
10. **Terminal State Bypass**: Client attempting to change a `completed` or `cancelled` appointment back to `confirmed`.
11. **Backdated Timestamp Spoofing**: Client submitting `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`.
12. **Oversized ID / String Poisoning**: Submitting a `200`-char `serviceId` or `500`-char `clientAlias` on `queueTickets`.
