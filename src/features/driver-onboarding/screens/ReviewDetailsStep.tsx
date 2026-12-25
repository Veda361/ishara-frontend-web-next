'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Bus,
  Calendar,
  Compass,
  FileCheck2,
  IdCard,
  MapPin,
  Phone,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { isDocumentVerificationDisabled } from '@/config/app';
import { APP_ROUTES } from '@/config/routes';
import { formatIndianPhoneDisplay } from '@/features/auth/schemas/authSchemas';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import {
  ReviewSection,
  type ReviewItem,
} from '@/features/driver-onboarding/components/ReviewSection';
import {
  DRIVING_EXPERIENCE_OPTIONS,
  PREFERRED_VEHICLE_OPTIONS,
} from '@/features/driver-onboarding/constants';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { validatePreSubmission } from '@/features/driver-onboarding/schemas/onboardingSchemas';
import { driverOnboardingService } from '@/features/driver-onboarding/services/driverOnboardingService';
import styles from './OnboardingSteps.module.css';

function formatDob(isoDate: string): string {
  if (!isoDate) return 'Not set';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function ReviewDetailsStep() {
  const router = useRouter();
  const {
    data,
    currentStepNumber,
    totalSteps,
    goToStep,
    markSubmitted,
  } = useDriverOnboarding();

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const expLabel =
    DRIVING_EXPERIENCE_OPTIONS.find(
      (o) => o.value === data.drivingDetails.drivingExperience,
    )?.label ?? data.drivingDetails.drivingExperience;

  const vehiclePrefLabel =
    PREFERRED_VEHICLE_OPTIONS.find(
      (o) => o.value === data.drivingDetails.preferredVehicleType,
    )?.label ?? data.drivingDetails.preferredVehicleType;

  const driverTypeLabel =
    data.driverType === 'INDIVIDUAL'
      ? 'Individual Driver (Independent)'
      : data.driverType === 'AGENCY'
        ? 'Agency Driver'
        : 'Not selected';

  const docSummary = isDocumentVerificationDisabled()
    ? ['Disabled for development phase (skipped)']
    : [
        data.documents.DRIVING_LICENSE
          ? `Licence: ${data.documents.DRIVING_LICENSE.fileName}${data.documents.DRIVING_LICENSE.needsReattach ? ' (re-attach required)' : ''}`
          : 'Licence: Missing',
        data.documents.DRIVER_PHOTO
          ? `Photo: ${data.documents.DRIVER_PHOTO.fileName}${data.documents.DRIVER_PHOTO.needsReattach ? ' (re-attach required)' : ''}`
          : 'Photo: Missing',
        data.documents.IDENTITY_DOC
          ? `ID Doc: ${data.documents.IDENTITY_DOC.fileName}`
          : null,
      ].filter((x): x is string => Boolean(x));

  const reviewItems: ReviewItem[] = [
    {
      id: 'fullName',
      label: 'Full Name',
      lines: [data.basicDetails.fullName || 'Not provided'],
      icon: User,
      onEdit: () => goToStep('BASIC_DETAILS', { fromReview: true }),
    },
    {
      id: 'mobileNumber',
      label: 'Mobile Number',
      lines: [formatIndianPhoneDisplay(data.basicDetails.mobileNumber)],
      icon: Phone,
      onEdit: () => goToStep('BASIC_DETAILS', { fromReview: true }),
    },
    {
      id: 'dob',
      label: 'Date of Birth',
      lines: [formatDob(data.basicDetails.dateOfBirth)],
      icon: Calendar,
      onEdit: () => goToStep('BASIC_DETAILS', { fromReview: true }),
    },
    {
      id: 'address',
      label: 'Address',
      lines: [data.basicDetails.address || 'Not provided'],
      icon: MapPin,
      onEdit: () => goToStep('BASIC_DETAILS', { fromReview: true }),
    },
    {
      id: 'driverType',
      label: 'Driver Operating Category',
      lines: [driverTypeLabel],
      icon: Shield,
      onEdit: () => goToStep('DRIVER_TYPE', { fromReview: true }),
    },
    {
      id: 'experience',
      label: 'Driving Experience',
      lines: [expLabel],
      icon: Compass,
      onEdit: () => goToStep('DETAILS_DOCUMENTS', { fromReview: true }),
    },
    {
      id: 'preferredVehicle',
      label: 'Preferred Vehicle Type',
      lines: [vehiclePrefLabel],
      icon: Bus,
      onEdit: () => goToStep('DETAILS_DOCUMENTS', { fromReview: true }),
    },
    {
      id: 'licenseNumber',
      label: 'Driving License Number',
      lines: [data.drivingDetails.drivingLicenseNumber || 'Not provided'],
      icon: IdCard,
      onEdit: () => goToStep('DETAILS_DOCUMENTS', { fromReview: true }),
    },
    {
      id: 'emergencyContact',
      label: 'Emergency Contact',
      lines: [
        data.emergencyContact.contactName || 'Not provided',
        data.emergencyContact.relationship,
        formatIndianPhoneDisplay(data.emergencyContact.phoneNumber),
      ],
      icon: Users,
      onEdit: () => goToStep('DETAILS_DOCUMENTS', { fromReview: true }),
    },
    {
      id: 'documents',
      label: 'Uploaded Documents',
      lines: docSummary,
      icon: FileCheck2,
      onEdit: () => goToStep('DETAILS_DOCUMENTS', { fromReview: true }),
    },
  ];

  if (data.driverType === 'INDIVIDUAL') {
    reviewItems.push({
      id: 'personalVehicle',
      label: 'Personal Vehicle Details',
      lines: [
        `${data.individualVehicleDetails.vehicleModel || 'Model pending'} · ${data.individualVehicleDetails.registrationNumber || 'Reg pending'}`,
        `RC: ${data.individualVehicleDetails.rcNumber || 'Missing'} · Insurance: ${data.individualVehicleDetails.insuranceNumber || 'Missing'}`,
      ],
      icon: Bus,
      onEdit: () => goToStep('DETAILS_DOCUMENTS', { fromReview: true }),
    });
  } else if (data.driverType === 'AGENCY') {
    reviewItems.push({
      id: 'agencyMembership',
      label: 'Selected Transport Agency',
      lines: data.agencySelection
        ? [
            data.agencySelection.agencyName,
            data.agencySelection.agencyLocation,
          ]
        : ['No agency selected'],
      icon: Building2,
      onEdit: () => goToStep('AGENCY_SELECTION', { fromReview: true }),
    });
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const validation = validatePreSubmission(data);
    if (!validation.success) {
      setErrorMsg(
        validation.formError ??
          'Please complete all required sections before submitting.',
      );
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    const res = await driverOnboardingService.submitOnboardingApplication(data);
    if (
      !res.ok ||
      !res.data ||
      res.data.applicationStatus === 'DRAFT' ||
      !res.data.verification?.activeCaseId
    ) {
      setErrorMsg(
        res.error ??
          'Profile completed. Please upload and submit your required documents to start verification.',
      );
      setSubmitting(false);
      return;
    }

    markSubmitted(res.data);
    router.push(APP_ROUTES.driver.submitted);
  };

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          currentStep={currentStepNumber}
          totalSteps={totalSteps}
          onBack={() =>
            goToStep(
              data.driverType === 'AGENCY'
                ? 'AGENCY_SELECTION'
                : 'DETAILS_DOCUMENTS',
            )
          }
          backLabel="Back"
        />
      }
    >
      <form onSubmit={handleSubmit} className={styles.stepForm} noValidate>
        <div className={styles.heroHeader}>
          <div className={styles.heroText}>
            <h1 className={styles.heading}>Review Your Details</h1>
            <p className={styles.subtitle}>
              Please check and confirm your information before submitting.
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

        <ErrorMessage message={errorMsg} />

        <ReviewSection items={reviewItems} />

        {submitting ? (
          <LoadingState compact label="Submitting application for verification..." />
        ) : null}

        <div className={styles.footerBar}>
          <PrimaryButton
            type="submit"
            variant="driver"
            size="lg"
            fullWidth
            disabled={submitting}
          >
            <span>
              {submitting ? 'Submitting...' : 'Submit for Verification'}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </PrimaryButton>
        </div>
      </form>
    </OnboardingShell>
  );
}

