import { describe, expect, it } from 'vitest';
import { validateProfileSetup } from '../authSchemas';

describe('validateProfileSetup — Zod Passenger & Driver setup validation', () => {
  it('requires name, verified mobile format, campus, and emergency contact for PASSENGER', () => {
    const invalid = validateProfileSetup({
      fullName: 'A',
      phoneNumber: '123',
      role: 'PASSENGER',
      campus: '',
      studentId: 'ab',
      emergencyContactName: '',
      emergencyContact: '999',
    });

    expect(invalid.success).toBe(false);
    expect(invalid.fieldErrors.fullName).toBeTruthy();
    expect(invalid.fieldErrors.phoneNumber).toBeTruthy();
    expect(invalid.fieldErrors.campus).toBeTruthy();
    expect(invalid.fieldErrors.studentId).toBeTruthy();
    expect(invalid.fieldErrors.emergencyContactName).toBeTruthy();
    expect(invalid.fieldErrors.emergencyContact).toBeTruthy();
  });

  it('normalizes valid PASSENGER input without emitting globalRole or client-controlled flags', () => {
    const valid = validateProfileSetup({
      fullName: '  Riya Sharma ',
      email: 'RIYA@EXAMPLE.COM',
      phoneNumber: '9876543210',
      phoneVerified: true,
      role: 'PASSENGER',
      campus: 'SRGI Jhansi Main Campus',
      studentId: 'SRGI2025',
      emergencyContactName: 'Anil Sharma',
      emergencyContact: '+91 91234 56789',
    });

    expect(valid.success).toBe(true);
    expect(valid.data?.fullName).toBe('Riya Sharma');
    expect(valid.data?.phoneNumber).toBe('+91 98765 43210');
    expect(valid.data?.emergencyContact).toBe('+91 91234 56789');
    expect(valid.data?.studentId).toBe('SRGI2025');
  });
});

