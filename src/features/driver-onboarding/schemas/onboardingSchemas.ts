import { isDocumentVerificationDisabled } from '@/config/app';
import { DOCUMENT_REQUIREMENTS } from '@/features/driver-onboarding/constants';
import type {
  DriverBasicDetails,
  DriverDocumentKind,
  DriverEmergencyContact,
  DriverExperienceAndLicense,
  DriverOnboardingData,
  IndividualVehicleDetails,
} from '@/features/driver-onboarding/types';
import {
  normalizeIndianPhoneDigits,
  type ValidationResult,
} from '@/features/auth/schemas/authSchemas';

export function validateBasicDetails(
  values: DriverBasicDetails,
): ValidationResult<DriverBasicDetails> {
  const fieldErrors: Record<string, string> = {};
  const fullName = values.fullName.trim();
  const mobileDigits = normalizeIndianPhoneDigits(values.mobileNumber);
  const address = values.address.trim();

  if (fullName.length < 2) {
    fieldErrors.fullName = 'Full name is required (at least 2 characters).';
  }

  if (mobileDigits.length !== 10 || !/^[6-9]\d{9}$/.test(mobileDigits)) {
    fieldErrors.mobileNumber = 'Enter a valid 10-digit mobile number starting with 6–9.';
  }

  if (!values.dateOfBirth) {
    fieldErrors.dateOfBirth = 'Date of birth is required.';
  } else {
    const dob = new Date(`${values.dateOfBirth}T00:00:00`);
    const now = new Date();
    if (Number.isNaN(dob.getTime())) {
      fieldErrors.dateOfBirth = 'Enter a valid date of birth.';
    } else if (dob > now) {
      fieldErrors.dateOfBirth = 'Date of birth cannot be in the future.';
    } else {
      let age = now.getFullYear() - dob.getFullYear();
      const monthDiff = now.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
        age -= 1;
      }
      if (age < 18) {
        fieldErrors.dateOfBirth = 'Drivers must be at least 18 years old.';
      } else if (age > 85) {
        fieldErrors.dateOfBirth = 'Please verify the entered date of birth.';
      }
    }
  }

  if (address.length < 4) {
    fieldErrors.address = 'Please enter your city/area address or use current location.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      fieldErrors,
      formError: 'Please fix the highlighted basic details before continuing.',
    };
  }

  return {
    success: true,
    fieldErrors: {},
    data: {
      ...values,
      fullName,
      mobileNumber: mobileDigits,
      address,
    },
  };
}

export function validateDocumentFile(
  kind: DriverDocumentKind,
  file: File,
): string | null {
  const rules = DOCUMENT_REQUIREMENTS[kind];
  if (!rules.allowedMimeTypes.includes(file.type)) {
    return `Unsupported file type for ${rules.title}. Please upload ${rules.accept.replaceAll('.', '').toUpperCase()}.`;
  }
  if (file.size > rules.maxSizeBytes) {
    return `${rules.title} exceeds the 5 MB file size limit.`;
  }
  if (file.size === 0) {
    return `${rules.title} appears to be empty.`;
  }
  return null;
}

export function validateDriverDetailsAndDocuments(params: {
  driverType: 'INDIVIDUAL' | 'AGENCY';
  drivingDetails: DriverExperienceAndLicense;
  emergencyContact: DriverEmergencyContact;
  documents: DriverOnboardingData['documents'];
  individualVehicleDetails: IndividualVehicleDetails;
}): ValidationResult<null> {
  const fieldErrors: Record<string, string> = {};

  const license = params.drivingDetails.drivingLicenseNumber.trim().toUpperCase();
  if (license.length < 6) {
    fieldErrors.drivingLicenseNumber =
      'Enter a valid driving licence number (e.g. UP32 20150012345).';
  }

  const emergencyName = params.emergencyContact.contactName.trim();
  const emergencyPhone = normalizeIndianPhoneDigits(params.emergencyContact.phoneNumber);
  if (emergencyName.length < 2) {
    fieldErrors.emergencyContactName = 'Emergency contact name is required.';
  }
  if (emergencyPhone.length !== 10 || !/^[6-9]\d{9}$/.test(emergencyPhone)) {
    fieldErrors.emergencyContactPhone =
      'Enter a valid 10-digit emergency contact mobile number.';
  }
  if (!params.emergencyContact.relationship.trim()) {
    fieldErrors.emergencyRelationship = 'Select a relationship.';
  }

  if (!isDocumentVerificationDisabled()) {
    (['DRIVING_LICENSE', 'DRIVER_PHOTO', 'IDENTITY_DOC'] as const).forEach((kind) => {
      const doc = params.documents[kind];
      if (!doc) {
        fieldErrors[`doc_${kind}`] = `Please upload ${DOCUMENT_REQUIREMENTS[kind].title}.`;
        return;
      }
      if (doc.uploadState === 'ERROR') {
        fieldErrors[`doc_${kind}`] =
          doc.errorMessage ??
          `Retry or replace the ${DOCUMENT_REQUIREMENTS[kind].title} upload.`;
        return;
      }
      if (doc.uploadState !== 'UPLOADED' || !doc.storageObjectId) {
        fieldErrors[`doc_${kind}`] = `Please complete uploading ${DOCUMENT_REQUIREMENTS[kind].title}.`;
      }
    });
  }

  // Personal vehicle registration is handled separately in Vehicles; validate only if provided here
  if (params.driverType === 'INDIVIDUAL') {
    const reg = params.individualVehicleDetails.registrationNumber.trim().toUpperCase();
    const model = params.individualVehicleDetails.vehicleModel.trim();
    const rc = params.individualVehicleDetails.rcNumber.trim();
    const insurance = params.individualVehicleDetails.insuranceNumber.trim();

    if (reg.length > 0 && reg.length < 6) {
      fieldErrors.vehicleRegistration =
        'Enter a valid vehicle registration number (e.g. UP93 AB 1234).';
    }
    if (model.length > 0 && model.length < 2) {
      fieldErrors.vehicleModel = 'Enter a valid vehicle make & model.';
    }
    if (rc.length > 0 && rc.length < 4) {
      fieldErrors.vehicleRc = 'Registration Certificate (RC) number must be at least 4 characters.';
    }
    if (insurance.length > 0 && insurance.length < 4) {
      fieldErrors.vehicleInsurance = 'Insurance policy number must be at least 4 characters.';
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      fieldErrors,
      formError: 'Please complete all required driver details and uploads.',
    };
  }

  return {
    success: true,
    fieldErrors: {},
    data: null,
  };
}

export function validatePreSubmission(
  data: DriverOnboardingData,
): ValidationResult<null> {
  const basicCheck = validateBasicDetails(data.basicDetails);
  if (!basicCheck.success) {
    return {
      success: false,
      fieldErrors: basicCheck.fieldErrors,
      formError: 'Basic details are incomplete or invalid. Please review Step 1.',
    };
  }

  if (!data.driverType) {
    return {
      success: false,
      fieldErrors: { driverType: 'Select Individual Driver or Agency Driver before submitting.' },
      formError: 'Driver operating type must be selected before submission.',
    };
  }

  const detailsCheck = validateDriverDetailsAndDocuments({
    driverType: data.driverType,
    drivingDetails: data.drivingDetails,
    emergencyContact: data.emergencyContact,
    documents: data.documents,
    individualVehicleDetails: data.individualVehicleDetails,
  });

  if (!detailsCheck.success) {
    return {
      success: false,
      fieldErrors: detailsCheck.fieldErrors,
      formError: 'Driver details, documents, or vehicle fields need attention before submission.',
    };
  }

  if (data.driverType === 'AGENCY' && !data.agencySelection) {
    return {
      success: false,
      fieldErrors: {
        agencySelection:
          'Accept an agency invitation or select your active agency before submitting.',
      },
      formError:
        'Agency drivers must accept an agency invitation token before submitting.',
    };
  }

  return {
    success: true,
    fieldErrors: {},
    data: null,
  };
}

