import { z } from '@ishaara/shared-types';
import type { AccountRole, UserProfileData } from '@/types/auth';
import { OTP_LENGTH } from '@/lib/constants';

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  fieldErrors: Record<string, string>;
  formError?: string;
}

export function normalizeIndianPhoneDigits(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function formatIndianPhoneDisplay(digits: string): string {
  const clean = normalizeIndianPhoneDigits(digits);
  if (clean.length <= 5) return clean ? `+91 ${clean}` : '+91';
  return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function maskIndianPhoneNumber(digits: string): string {
  const clean = normalizeIndianPhoneDigits(digits);
  if (clean.length !== 10) return formatIndianPhoneDisplay(clean);
  return `+91 ${clean.slice(0, 2)}••• •${clean.slice(6)}`;
}

export function validatePhoneInput(rawDigits: string): ValidationResult<{ phoneDigits: string }> {
  const digits = normalizeIndianPhoneDigits(rawDigits);
  if (digits.length === 0) {
    return {
      success: false,
      fieldErrors: { phoneNumber: 'Enter your 10-digit mobile number to continue.' },
    };
  }
  if (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits)) {
    return {
      success: false,
      fieldErrors: {
        phoneNumber: 'Enter a valid 10-digit Indian mobile number starting with 6–9.',
      },
    };
  }
  return {
    success: true,
    data: { phoneDigits: digits },
    fieldErrors: {},
  };
}

export function validateEmailInput(rawEmail: string): ValidationResult<{ email: string }> {
  const email = rawEmail.trim().toLowerCase();
  if (!email) {
    return {
      success: false,
      fieldErrors: { email: 'Enter your email address to continue.' },
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      success: false,
      fieldErrors: { email: 'Enter a valid email address (e.g. driver@example.com).' },
    };
  }
  return {
    success: true,
    data: { email },
    fieldErrors: {},
  };
}

export function validateOtpCode(code: string): ValidationResult<{ code: string }> {
  const digits = code.replace(/\D/g, '');
  if (digits.length < OTP_LENGTH) {
    return {
      success: false,
      fieldErrors: { otp: `Enter the complete ${OTP_LENGTH}-digit verification code.` },
    };
  }
  return {
    success: true,
    data: { code: digits.slice(0, OTP_LENGTH) },
    fieldErrors: {},
  };
}

export interface ProfileFormValues {
  fullName: string;
  email?: string;
  phoneNumber: string;
  phoneVerified?: boolean;
  role: AccountRole;
  campus: string;
  studentId: string;
  emergencyContactName?: string;
  emergencyContact: string;
}

const passengerSetupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(80, 'Full name must be 80 characters or fewer.'),
  campus: z.string().trim().min(1, 'Please select your college or campus.'),
  studentId: z
    .string()
    .trim()
    .refine(
      (val) => val.length === 0 || (val.length >= 3 && val.length <= 50),
      'Student ID must be 3–50 characters if provided.',
    ),
  emergencyContactName: z
    .string()
    .trim()
    .min(2, 'Please enter an emergency contact name (at least 2 characters).')
    .max(120, 'Emergency contact name must be 120 characters or fewer.'),
});

export function validateProfileSetup(
  values: ProfileFormValues,
): ValidationResult<UserProfileData> {
  const fieldErrors: Record<string, string> = {};

  const fullName = values.fullName.trim();
  const phoneDigits = normalizeIndianPhoneDigits(values.phoneNumber);
  const campus = values.campus.trim();
  const studentId = values.studentId.trim();
  const emergencyContactName = (values.emergencyContactName ?? '').trim();
  const emergencyDigits = values.emergencyContact.replace(/\D/g, '');
  const localEmergencyTen =
    emergencyDigits.length === 12 && emergencyDigits.startsWith('91')
      ? emergencyDigits.slice(2)
      : emergencyDigits;

  if (values.role === 'PASSENGER') {
    const parsed = passengerSetupSchema.safeParse({
      fullName,
      campus,
      studentId,
      emergencyContactName,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
    }

    if (phoneDigits.length !== 10 || !/^[6-9]\d{9}$/.test(phoneDigits)) {
      fieldErrors.phoneNumber =
        'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }

    if (!localEmergencyTen || !/^[6-9]\d{9}$/.test(localEmergencyTen)) {
      fieldErrors.emergencyContact =
        'Enter a valid 10-digit emergency contact number (required for passenger safety).';
    }
  } else {
    if (fullName.length < 2) {
      fieldErrors.fullName = 'Please enter your full name (at least 2 characters).';
    } else if (fullName.length > 80) {
      fieldErrors.fullName = 'Full name must be 80 characters or fewer.';
    }
    if (emergencyContactName.length > 0 && emergencyContactName.length < 2) {
      fieldErrors.emergencyContactName =
        'Enter at least 2 characters for emergency contact name, or leave blank.';
    }
    if (emergencyDigits.length > 0 && !/^[6-9]\d{9}$/.test(localEmergencyTen)) {
      fieldErrors.emergencyContact =
        'Enter a valid 10-digit emergency contact number, or leave blank.';
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      fieldErrors,
      formError: 'Please review the highlighted profile fields before continuing.',
    };
  }

  return {
    success: true,
    fieldErrors: {},
    data: {
      fullName,
      email: values.email?.trim() || undefined,
      phoneNumber:
        phoneDigits.length === 10
          ? formatIndianPhoneDisplay(phoneDigits)
          : values.phoneNumber,
      phoneVerified: values.phoneVerified ?? false,
      role: values.role,
      campus:
        campus ||
        (values.role === 'DRIVER_CONDUCTOR'
          ? 'Fleet Hub Pending Assignment'
          : ''),
      studentId: values.role === 'PASSENGER' && studentId ? studentId : undefined,
      emergencyContactName: emergencyContactName || undefined,
      emergencyContact:
        localEmergencyTen && /^[6-9]\d{9}$/.test(localEmergencyTen)
          ? formatIndianPhoneDisplay(localEmergencyTen)
          : values.emergencyContact.trim() || undefined,
    },
  };
}

