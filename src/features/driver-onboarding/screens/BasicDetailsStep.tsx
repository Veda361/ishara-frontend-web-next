'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  LocateFixed,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { APP_ROUTES } from '@/config/routes';
import {
  buildReverseGeocodedSnapshot,
  DESKTOP_ACCURACY_DISCLAIMER,
  getHonestLocationStatusPresentation,
  requestFreshBrowserPosition,
} from '@/lib/location/browserGeolocation';
import { webApiClient } from '@/lib/api-client';
import { normalizeIndianPhoneDigits } from '@/features/auth/schemas/authSchemas';
import { OnboardingHeader } from '@/features/driver-onboarding/components/OnboardingHeader';
import { OnboardingInput } from '@/features/driver-onboarding/components/OnboardingInput';
import { OnboardingShell } from '@/features/driver-onboarding/components/OnboardingShell';
import { COUNTRY_CODES } from '@/features/driver-onboarding/constants';
import { useDriverOnboarding } from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { validateBasicDetails } from '@/features/driver-onboarding/schemas/onboardingSchemas';
import type { DriverBasicDetails } from '@/features/driver-onboarding/types';
import styles from './OnboardingSteps.module.css';

export function BasicDetailsStep() {
  const router = useRouter();
  const {
    data,
    currentStepNumber,
    totalSteps,
    saveBasicDetails,
    editReturnToReview,
    goToStep,
  } = useDriverOnboarding();

  const [values, setValues] = useState<DriverBasicDetails>(data.basicDetails);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [pendingLocation, setPendingLocation] = useState<{
    coordinates: { latitude: number; longitude: number };
    accuracyMeters: number;
    recordedAtIso: string;
    address: string;
    statusLabel: string;
    sourceLabel: string;
    isApproximate: boolean;
    isDesktopBrowser: boolean;
    reverseGeocodeError: string | null;
  } | null>(null);

  const handleUseCurrentLocation = async () => {
    setLocationMessage(null);
    setPendingLocation(null);
    setLocating(true);
    try {
      const fresh = await requestFreshBrowserPosition({ maximumAgeMs: 0 });
      if (!fresh.ok) {
        setLocationMessage(`${fresh.message} Please enter your address manually.`);
        return;
      }

      const pos = fresh.position;
      const presentation = getHonestLocationStatusPresentation(pos.status, pos, 'DEVICE');
      const isDesktop = pos.deviceProfile.environment === 'DESKTOP_OR_LAPTOP';
      const fallbackText = `Current Location (${pos.coordinates.latitude.toFixed(5)}, ${pos.coordinates.longitude.toFixed(5)})`;

      let resolvedAddress = fallbackText;
      let reverseError: string | null = null;
      try {
        const geocoded = await webApiClient.maps.reverseGeocode(pos.coordinates);
        const snapshot = buildReverseGeocodedSnapshot({
          sourceCoordinates: pos.coordinates,
          geocodeResult: geocoded,
          accuracyMeters: pos.accuracyMeters,
          recordedAtIso: pos.recordedAtIso,
          sourceMode: 'DEVICE',
          isApproximate: pos.isLowAccuracy || isDesktop,
        });
        resolvedAddress = snapshot.formattedAddress;
      } catch (err: unknown) {
        reverseError =
          err instanceof Error
            ? `Reverse geocoding failed (${err.message}); exact coordinates remain intact.`
            : 'Unable to look up street address.';
      }

      // Require explicit driver confirmation before updating address field.
      setPendingLocation({
        coordinates: pos.coordinates,
        accuracyMeters: pos.accuracyMeters,
        recordedAtIso: pos.recordedAtIso,
        address: resolvedAddress,
        statusLabel: presentation.label,
        sourceLabel: presentation.sourceLabel,
        isApproximate: pos.isLowAccuracy || pos.isNetworkEstimated,
        isDesktopBrowser: isDesktop,
        reverseGeocodeError: reverseError,
      });
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validation = validateBasicDetails(values);
    if (!validation.success || !validation.data) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.formError ?? null);
      return;
    }

    setFieldErrors({});
    saveBasicDetails(validation.data);
  };

  return (
    <OnboardingShell
      header={
        <OnboardingHeader
          currentStep={currentStepNumber}
          totalSteps={totalSteps}
          onBack={() =>
            editReturnToReview
              ? goToStep('REVIEW')
              : router.push(APP_ROUTES.driver.login)
          }
          backLabel={editReturnToReview ? 'Back to Review' : 'Back to Login'}
        />
      }
    >
      <form onSubmit={handleSubmit} className={styles.stepForm} noValidate>
        <div className={styles.heroHeader}>
          <div className={styles.heroText}>
            <h1 className={styles.heading}>Your Basic Details</h1>
            <p className={styles.subtitle}>
              Let&apos;s set up your driver profile. This helps us verify and
              assign you appropriately.
            </p>
          </div>

          <Image
            src="/images/driver/driver-steering-avatar.png"
            alt="Driver steering illustration"
            width={150}
            height={150}
            priority
            className={styles.heroIllustration}
          />
        </div>

        <ErrorMessage message={formError} />

        <div className={styles.fieldsColumn}>
          <OnboardingInput
            id="basic-full-name"
            label="Full Name"
            icon={User}
            error={fieldErrors.fullName}
          >
            <input
              id="basic-full-name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={values.fullName}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, fullName: e.target.value }));
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                }
              }}
              className={styles.rawInput}
            />
          </OnboardingInput>

          <OnboardingInput
            id="basic-mobile"
            label="Mobile Number"
            icon={Phone}
            error={fieldErrors.mobileNumber}
          >
            <div className={styles.phoneRow}>
              <div className={styles.countryWrap}>
                <select
                  aria-label="Country code"
                  value={values.countryCode}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, countryCode: e.target.value }))
                  }
                  className={styles.countrySelect}
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className={styles.chevronIcon} aria-hidden="true" />
              </div>
              <span className={styles.phoneDivider} aria-hidden="true" />
              <input
                id="basic-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={values.mobileNumber}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    mobileNumber: normalizeIndianPhoneDigits(e.target.value),
                  }));
                  if (fieldErrors.mobileNumber) {
                    setFieldErrors((prev) => ({ ...prev, mobileNumber: '' }));
                  }
                }}
                className={styles.rawInput}
              />
            </div>
          </OnboardingInput>

          <OnboardingInput
            id="basic-dob"
            label="Date of Birth"
            icon={Calendar}
            error={fieldErrors.dateOfBirth}
            hint="Drivers must be at least 18 years old."
          >
            <input
              id="basic-dob"
              type="date"
              max={new Date().toISOString().split('T')[0]}
              value={values.dateOfBirth}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, dateOfBirth: e.target.value }));
                if (fieldErrors.dateOfBirth) {
                  setFieldErrors((prev) => ({ ...prev, dateOfBirth: '' }));
                }
              }}
              className={styles.rawInput}
            />
          </OnboardingInput>

          <div className={styles.addressGroup}>
            <OnboardingInput
              id="basic-address"
              label="Address"
              icon={MapPin}
              error={fieldErrors.address}
            >
              <input
                id="basic-address"
                type="text"
                autoComplete="street-address"
                placeholder="e.g. Jhansi, Uttar Pradesh"
                value={values.address}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    address: e.target.value,
                    usedCurrentLocation: false,
                  }));
                  if (fieldErrors.address) {
                    setFieldErrors((prev) => ({ ...prev, address: '' }));
                  }
                }}
                className={styles.rawInput}
              />
            </OnboardingInput>

            <button
              type="button"
              onClick={() => void handleUseCurrentLocation()}
              disabled={locating}
              className={styles.locationBtn}
            >
              <LocateFixed size={17} aria-hidden="true" />
              <span>
                {locating ? 'Detecting location...' : 'Use current location'}
              </span>
            </button>

            {pendingLocation ? (
              <div
                role="alertdialog"
                aria-label="Confirm detected residential address"
                style={{
                  marginTop: '8px',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  border: '1px solid #fcd34d',
                  backgroundColor: '#fffbeb',
                  color: '#1e293b',
                  fontSize: '0.8rem',
                  lineHeight: 1.45,
                }}
              >
                <p style={{ margin: '0 0 4px', fontWeight: 700 }}>
                  {pendingLocation.statusLabel} (±
                  {Math.round(pendingLocation.accuracyMeters)} m)
                </p>
                <p style={{ margin: '0 0 4px' }}>
                  <strong>Coordinates:</strong>{' '}
                  {pendingLocation.coordinates.latitude.toFixed(5)},{' '}
                  {pendingLocation.coordinates.longitude.toFixed(5)}
                </p>
                <p style={{ margin: '0 0 4px' }}>
                  <strong>Address:</strong> {pendingLocation.address}
                </p>
                <p style={{ margin: '0 0 6px', fontSize: '0.74rem', color: '#475569' }}>
                  {pendingLocation.sourceLabel} · Captured{' '}
                  {new Date(pendingLocation.recordedAtIso).toLocaleTimeString('en-IN')}
                </p>
                {pendingLocation.reverseGeocodeError ? (
                  <p style={{ margin: '0 0 6px', color: '#b91c1c', fontWeight: 600 }}>
                    {pendingLocation.reverseGeocodeError}
                  </p>
                ) : null}
                {pendingLocation.isApproximate || pendingLocation.isDesktopBrowser ? (
                  <p style={{ margin: '0 0 8px', color: '#78350f' }}>
                    {DESKTOP_ACCURACY_DISCLAIMER}
                  </p>
                ) : null}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setValues((prev) => ({
                        ...prev,
                        address: pendingLocation.address,
                        usedCurrentLocation: true,
                      }));
                      setFieldErrors((prev) => ({ ...prev, address: '' }));
                      setLocationMessage(
                        `${pendingLocation.statusLabel} confirmed (±${Math.round(pendingLocation.accuracyMeters)} m).`,
                      );
                      setPendingLocation(null);
                    }}
                    style={{
                      border: '1px solid #16a34a',
                      backgroundColor: '#16a34a',
                      color: '#ffffff',
                      borderRadius: '8px',
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Confirm Address
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingLocation(null);
                      setLocationMessage('Discarded detected address. Enter your address manually.');
                    }}
                    style={{
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      color: '#334155',
                      borderRadius: '8px',
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Enter Manually
                  </button>
                </div>
              </div>
            ) : null}

            {locationMessage ? (
              <p className={styles.locationNote} role="status">
                {locationMessage}
              </p>
            ) : null}
          </div>
        </div>

        <div className={styles.footerBar}>
          <PrimaryButton type="submit" variant="driver" size="lg" fullWidth>
            <span>{editReturnToReview ? 'Save & Return to Review' : 'Next'}</span>
            <ArrowRight size={18} aria-hidden="true" />
          </PrimaryButton>
        </div>
      </form>
    </OnboardingShell>
  );
}

