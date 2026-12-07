/**
 * Payload-First Security TDD Test Suite for Corte & Navalha Firestore Rules.
 * Run against Firebase Emulator with @firebase/rules-unit-testing when emulators are active.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Shadow field injection on appointment', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Identity spoofing userId on appointment', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email write attempt', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Blanket PII list on appointments', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Orphaned appointment without bookedSlots batch write', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Appointment referencing nonexistent serviceId', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Non-admin modifying shopConfig availability', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Non-admin creating dateOverrides holiday block', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Self-assigned admin escalation on /admins/{uid}', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Terminal state bypass from cancelled/completed to confirmed', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Backdated createdAt timestamp spoofing', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Oversized string/ID resource poisoning', expected: 'PERMISSION_DENIED' },
] as const;
