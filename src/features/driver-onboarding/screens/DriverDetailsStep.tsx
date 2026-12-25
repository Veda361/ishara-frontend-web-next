'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  Bus,
  Car,
  ChevronDown,
  Compass,
  FileCheck2,
  IdCard,
  Phone,
  Shield,
  Truck,
  User,
  Users,
} from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { isDocumentVerificationDisabled } from '@/config/app';
import { DocumentUploader } from '@/features/driver-onboarding/components/DocumentUploader';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingInput } from '@/features/driver-onboarding/components/OnboardingInput';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  DRIVING_EXPERIENCE_OPTIONS,
  EMERGENCY_RELATIONSHIPS,
  PREFERRED_VEHICLE_OPTIONS,
  VEHICLE_OWNERSHIP_OPTIONS,
} from '@/features/driver-onboarding/constants';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { validateDriverDetailsAndDocuments } from '@/features/driver-onboarding/schemas/onboardingSchemas';
import { normalizeIndianPhoneDigits } from '@/features/auth/schemas/authSchemas';
import type {
  DriverEmergencyContact,
  DriverExperienceAndLicense,
  IndividualVehicleDetails,
  PreferredVehicleType,
} from '@/features/driver-onboarding/types';
import { cn } from '@/lib/utils';
import styles from './OnboardingSteps.module.css';

function renderVehicleIcon(type: PreferredVehicleType) {
  if (type === 'VAN_MINI_BUS') return <Truck size={22} aria-hidden="true" />;
  if (type === 'BOTH') return <Car size={22} aria-hidden="true" />;
  return <Bus size={22} aria-hidden="true" />;
}

export function DriverDetailsStep() {
  const {
    data,
    currentStepNumber,
    totalSteps,
    saveDetailsAndDocuments,
    setDocumentItem,
    goToStep,
    editReturnToReview,
  } = useDriverOnboarding();

  const driverType = data.driverType ?? 'AGENCY';
  const documentVerificationDisabled = isDocumentVerificationDisabled();

  const [drivingDetails, setDrivingDetails] =
    useState<DriverExperienceAndLicense>(data.drivingDetails);
  const [emergencyContact, setEmergencyContact] =
    useState<DriverEmergencyContact>(data.emergencyContact);
  const [vehicleDetails, setVehicleDetails] =
    useState<IndividualVehicleDetails>(data.individualVehicleDetails);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const clearError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validation = validateDriverDetailsAndDocuments({
      driverType,
      drivingDetails,
      emergencyContact,
      documents: data.documents,
      individualVehicleDetails: vehicleDetails,
    });

    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.formError ?? null);
      return;
    }

    setFieldErrors({});
    saveDetailsAndDocuments({
      drivingDetails: {
        ...drivingDetails,
        drivingLicenseNumber: drivingDetails.drivingLicenseNumber
          .trim()
          .toUpperCase(),
      },
      emergencyContact: {
        ...emergencyContact,
        contactName: emergencyContact.contactName.trim(),
        phoneNumber: normalizeIndianPhoneDigits(emergencyContact.phoneNumber),
      },
      individualVehicleDetails:
        driverType === 'INDIVIDUAL'
          ? {
              ...vehicleDetails,
              registrationNumber: vehicleDetails.registrationNumber
                .trim()
                .toUpperCase(),
              vehicleModel: vehicleDetails.vehicleModel.trim(),
              rcNumber: vehicleDetails.rcNumber.trim().toUpperCase(),
              insuranceNumber: vehicleDetails.insuranceNumber.trim().toUpperCase(),
              permitOrFitnessNumber: vehicleDetails.permitOrFitnessNumber
                .trim()
                .toUpperCase(),
            }
          : undefined,
    });
  };

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          currentStep={currentStepNumber}
          totalSteps={totalSteps}
          onBack={() => goToStep(editReturnToReview ? 'REVIEW' : 'DRIVER_TYPE')}
          backLabel={editReturnToReview ? 'Back to Review' : 'Back to Driver Type'}
        />
      }
    >
      <form onSubmit={handleSubmit} className={styles.stepForm} noValidate>
        <div className={styles.heroHeader}>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>
              {driverType === 'INDIVIDUAL'
                ? 'Individual Driver'
                : 'Agency Driver'}
            </p>
            <h1 className={styles.heading}>A Few More Details</h1>
            <p className={styles.subtitle}>
              This helps us verify your credentials and assign the right trips
              for you.
            </p>
          </div>

          <Image
            src="/images/driver/driver-thumbsup.png"
            alt="Driver thumbs up illustration"
            width={150}
            height={140}
            priority
            className={styles.heroIllustration}
          />
        </div>

        <ErrorMessage message={formError} />

        {/* Driving Experience */}
        <section className={styles.sectionCard}>
          <div className={styles.sectionCardHeader}>
            <span className={styles.sectionCircleIcon} aria-hidden="true">
              <Compass size={20} />
            </span>
            <div>
              <h2 className={styles.sectionCardTitle}>Driving Experience</h2>
              <p className={styles.sectionCardSub}>
                How many years have you been driving?
              </p>
            </div>
          </div>

          <div
            className={styles.choiceRow3}
            role="radiogroup"
            aria-label="Driving experience"
          >
            {DRIVING_EXPERIENCE_OPTIONS.map((opt) => {
              const selected = drivingDetails.drivingExperience === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() =>
                    setDrivingDetails((prev) => ({
                      ...prev,
                      drivingExperience: opt.value,
                    }))
                  }
                  className={cn(
                    styles.choicePill,
                    selected && styles.choicePillSelected,
                  )}
                >
                  <span
                    className={cn(
                      styles.radioDotOuter,
                      selected && styles.radioDotOuterActive,
                    )}
                    aria-hidden="true"
                  >
                    {selected ? <span className={styles.radioDotInner} /> : null}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Preferred Vehicle Type */}
        <section className={styles.sectionCard}>
          <div className={styles.sectionCardHeader}>
            <span className={styles.sectionCircleIcon} aria-hidden="true">
              <Bus size={20} />
            </span>
            <div>
              <h2 className={styles.sectionCardTitle}>Preferred Vehicle Type</h2>
              <p className={styles.sectionCardSub}>
                Which vehicles can you drive?
              </p>
            </div>
          </div>

          <div
            className={styles.choiceRow3}
            role="radiogroup"
            aria-label="Preferred vehicle type"
          >
            {PREFERRED_VEHICLE_OPTIONS.map((opt) => {
              const selected =
                drivingDetails.preferredVehicleType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() =>
                    setDrivingDetails((prev) => ({
                      ...prev,
                      preferredVehicleType: opt.value,
                    }))
                  }
                  className={cn(
                    styles.vehicleTile,
                    selected && styles.vehicleTileSelected,
                  )}
                >
                  {renderVehicleIcon(opt.value)}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <OnboardingInput
            id="driver-license-num"
            label="Driving Licence Number"
            icon={IdCard}
            error={fieldErrors.drivingLicenseNumber}
          >
            <input
              id="driver-license-num"
              type="text"
              placeholder="e.g. UP32 20150012345"
              value={drivingDetails.drivingLicenseNumber}
              onChange={(e) => {
                setDrivingDetails((prev) => ({
                  ...prev,
                  drivingLicenseNumber: e.target.value,
                }));
                clearError('drivingLicenseNumber');
              }}
              className={styles.rawInput}
            />
          </OnboardingInput>
        </section>

        {/* Emergency Contact */}
        <section className={styles.sectionCard}>
          <div className={styles.sectionCardHeader}>
            <span className={styles.sectionCircleIcon} aria-hidden="true">
              <Users size={20} />
            </span>
            <div>
              <h2 className={styles.sectionCardTitle}>Emergency Contact</h2>
              <p className={styles.sectionCardSub}>
                In case of emergency, who should we contact?
              </p>
            </div>
          </div>

          <OnboardingInput
            id="emergency-name"
            label="Contact Name"
            icon={User}
            error={fieldErrors.emergencyContactName}
          >
            <input
              id="emergency-name"
              type="text"
              placeholder="Enter contact full name"
              value={emergencyContact.contactName}
              onChange={(e) => {
                setEmergencyContact((prev) => ({
                  ...prev,
                  contactName: e.target.value,
                }));
                clearError('emergencyContactName');
              }}
              className={styles.rawInput}
            />
          </OnboardingInput>

          <OnboardingInput
            id="emergency-phone"
            label="Phone Number (+91)"
            icon={Phone}
            error={fieldErrors.emergencyContactPhone}
          >
            <input
              id="emergency-phone"
              type="tel"
              inputMode="numeric"
              placeholder="98765 67890"
              value={emergencyContact.phoneNumber}
              onChange={(e) => {
                setEmergencyContact((prev) => ({
                  ...prev,
                  phoneNumber: normalizeIndianPhoneDigits(e.target.value),
                }));
                clearError('emergencyContactPhone');
              }}
              className={styles.rawInput}
            />
          </OnboardingInput>

          <OnboardingInput
            id="emergency-rel"
            label="Relationship"
            icon={Users}
            error={fieldErrors.emergencyRelationship}
            trailing={<ChevronDown size={16} aria-hidden="true" />}
          >
            <select
              id="emergency-rel"
              value={emergencyContact.relationship}
              onChange={(e) => {
                setEmergencyContact((prev) => ({
                  ...prev,
                  relationship: e.target.value,
                }));
                clearError('emergencyRelationship');
              }}
              className={styles.rawSelect}
            >
              {EMERGENCY_RELATIONSHIPS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
            </select>
          </OnboardingInput>
        </section>

        {/* Required Documents */}
        <section className={styles.sectionCard}>
          <div className={styles.sectionCardHeader}>
            <span className={styles.sectionCircleIcon} aria-hidden="true">
              <FileCheck2 size={20} />
            </span>
            <div>
              <h2 className={styles.sectionCardTitle}>Verification Documents</h2>
              <p className={styles.sectionCardSub}>
                {documentVerificationDisabled
                  ? 'Temporarily disabled for the development phase.'
                  : 'Upload clear scans (files remain in session memory and are not persisted to localStorage).'}
              </p>
            </div>
          </div>

          {documentVerificationDisabled ? (
            <div className={styles.agencyInfoNote} role="status">
              <strong>Development Mode:</strong> Driving Licence, Driver
              Photograph, and Identity Document verification are disabled for
              now. You can continue onboarding without uploading documents.
            </div>
          ) : (
            <>
              <DocumentUploader
                kind="DRIVING_LICENSE"
                value={data.documents.DRIVING_LICENSE}
                onChange={(item) => {
                  setDocumentItem('DRIVING_LICENSE', item);
                  clearError('doc_DRIVING_LICENSE');
                }}
                error={fieldErrors.doc_DRIVING_LICENSE}
              />

              <DocumentUploader
                kind="DRIVER_PHOTO"
                value={data.documents.DRIVER_PHOTO}
                onChange={(item) => {
                  setDocumentItem('DRIVER_PHOTO', item);
                  clearError('doc_DRIVER_PHOTO');
                }}
                error={fieldErrors.doc_DRIVER_PHOTO}
              />

              <DocumentUploader
                kind="IDENTITY_DOC"
                value={data.documents.IDENTITY_DOC}
                onChange={(item) => {
                  setDocumentItem('IDENTITY_DOC', item);
                  clearError('doc_IDENTITY_DOC');
                }}
                error={fieldErrors.doc_IDENTITY_DOC}
              />
            </>
          )}
        </section>

        {/* Branch: Personal Vehicle ONLY for Individual Drivers */}
        {driverType === 'INDIVIDUAL' ? (
          <section className={styles.sectionCard}>
            <div className={styles.sectionCardHeader}>
              <span className={styles.sectionCircleIcon} aria-hidden="true">
                <Shield size={20} />
              </span>
              <div>
                <h2 className={styles.sectionCardTitle}>
                  Personal Vehicle Information
                </h2>
                <p className={styles.sectionCardSub}>
                  Required for independent Individual Driver verification.
                </p>
              </div>
            </div>

            <OnboardingInput
              id="veh-type"
              label="Personal Vehicle Category"
              icon={Bus}
              trailing={<ChevronDown size={16} aria-hidden="true" />}
            >
              <select
                id="veh-type"
                value={vehicleDetails.vehicleType}
                onChange={(e) =>
                  setVehicleDetails((prev) => ({
                    ...prev,
                    vehicleType: e.target.value as IndividualVehicleDetails['vehicleType'],
                  }))
                }
                className={styles.rawSelect}
              >
                <option value="BUS">Bus</option>
                <option value="VAN_MINI_BUS">Van / Mini Bus</option>
                <option value="AUTO_SHUTTLE">Shared Auto / Shuttle</option>
              </select>
            </OnboardingInput>

            <OnboardingInput
              id="veh-reg"
              label="Registration Number"
              icon={IdCard}
              error={fieldErrors.vehicleRegistration}
            >
              <input
                id="veh-reg"
                type="text"
                placeholder="e.g. UP93 AB 1234"
                value={vehicleDetails.registrationNumber}
                onChange={(e) => {
                  setVehicleDetails((prev) => ({
                    ...prev,
                    registrationNumber: e.target.value,
                  }));
                  clearError('vehicleRegistration');
                }}
                className={styles.rawInput}
              />
            </OnboardingInput>

            <OnboardingInput
              id="veh-ownership"
              label="Vehicle Ownership Status"
              icon={User}
              trailing={<ChevronDown size={16} aria-hidden="true" />}
            >
              <select
                id="veh-ownership"
                value={vehicleDetails.ownershipStatus}
                onChange={(e) =>
                  setVehicleDetails((prev) => ({
                    ...prev,
                    ownershipStatus: e.target.value as IndividualVehicleDetails['ownershipStatus'],
                  }))
                }
                className={styles.rawSelect}
              >
                {VEHICLE_OWNERSHIP_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </OnboardingInput>

            <OnboardingInput
              id="veh-model"
              label="Vehicle Make & Model"
              icon={Car}
              error={fieldErrors.vehicleModel}
            >
              <input
                id="veh-model"
                type="text"
                placeholder="e.g. Tata Starbus 2022"
                value={vehicleDetails.vehicleModel}
                onChange={(e) => {
                  setVehicleDetails((prev) => ({
                    ...prev,
                    vehicleModel: e.target.value,
                  }));
                  clearError('vehicleModel');
                }}
                className={styles.rawInput}
              />
            </OnboardingInput>

            <OnboardingInput
              id="veh-rc"
              label="RC Number"
              icon={FileCheck2}
              error={fieldErrors.vehicleRc}
            >
              <input
                id="veh-rc"
                type="text"
                placeholder="Registration Certificate number"
                value={vehicleDetails.rcNumber}
                onChange={(e) => {
                  setVehicleDetails((prev) => ({
                    ...prev,
                    rcNumber: e.target.value,
                  }));
                  clearError('vehicleRc');
                }}
                className={styles.rawInput}
              />
            </OnboardingInput>

            <OnboardingInput
              id="veh-insurance"
              label="Insurance Policy Number"
              icon={Shield}
              error={fieldErrors.vehicleInsurance}
            >
              <input
                id="veh-insurance"
                type="text"
                placeholder="Active commercial insurance number"
                value={vehicleDetails.insuranceNumber}
                onChange={(e) => {
                  setVehicleDetails((prev) => ({
                    ...prev,
                    insuranceNumber: e.target.value,
                  }));
                  clearError('vehicleInsurance');
                }}
                className={styles.rawInput}
              />
            </OnboardingInput>

            <OnboardingInput
              id="veh-permit"
              label="Permit / Fitness Number (Optional)"
              icon={FileCheck2}
            >
              <input
                id="veh-permit"
                type="text"
                placeholder="Optional permit or fitness reference"
                value={vehicleDetails.permitOrFitnessNumber}
                onChange={(e) =>
                  setVehicleDetails((prev) => ({
                    ...prev,
                    permitOrFitnessNumber: e.target.value,
                  }))
                }
                className={styles.rawInput}
              />
            </OnboardingInput>
          </section>
        ) : (
          <div className={styles.agencyInfoNote}>
            <strong>Agency-Assigned Vehicle:</strong> Because you selected{' '}
            <strong>Agency Driver</strong>, you do not need to register a
            personal vehicle here. Your transport agency will assign your
            vehicle and routes after membership approval.
          </div>
        )}

        <div className={styles.footerBar}>
          <PrimaryButton type="submit" variant="driver" size="lg" fullWidth>
            <span>
              {editReturnToReview
                ? 'Save & Return to Review'
                : driverType === 'AGENCY'
                  ? 'Next: Select Agency'
                  : 'Next: Review Details'}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </PrimaryButton>
        </div>
      </form>
    </OnboardingShell>
  );
}

