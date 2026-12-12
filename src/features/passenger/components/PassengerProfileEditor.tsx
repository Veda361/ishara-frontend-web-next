'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Save, ShieldCheck, X } from 'lucide-react';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingState } from '@/components/ui/LoadingState';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import {
  formatIndianPhoneDisplay,
  normalizeIndianPhoneDigits,
  validateProfileSetup,
} from '@/features/auth/schemas/authSchemas';
import { CAMPUS_OPTIONS } from '@/lib/constants';
import { webApiClient } from '@/lib/api-client';
import commonStyles from './PassengerCommon.module.css';

type SeatPref = 'ANY' | 'WINDOW' | 'FRONT';

export function PassengerProfileEditor() {
  const {
    state,
    user,
    passengerProfile,
    refreshServerSession,
    saveCompletedProfile,
  } = useAuthSession();

  const resolvedName =
    user?.name && !/^User \d{4}$/.test(user.name.trim())
      ? user.name
      : (state.profile?.fullName ?? '');
  const resolvedPhone = user?.phoneNumber
    ? formatIndianPhoneDisplay(normalizeIndianPhoneDigits(user.phoneNumber))
    : (state.profile?.phoneNumber ?? '');
  const resolvedCampus =
    typeof passengerProfile?.preferences?.campus === 'string' &&
    passengerProfile.preferences.campus.trim()
      ? passengerProfile.preferences.campus
      : (state.profile?.campus ?? CAMPUS_OPTIONS[0]);
  const resolvedStudentId =
    typeof passengerProfile?.preferences?.studentId === 'string'
      ? passengerProfile.preferences.studentId
      : (state.profile?.studentId ?? '');
  const resolvedEmergencyName =
    passengerProfile?.emergencyContactName ??
    state.profile?.emergencyContactName ??
    '';
  const resolvedEmergencyPhone = passengerProfile?.emergencyContactPhone
    ? formatIndianPhoneDisplay(
        normalizeIndianPhoneDigits(passengerProfile.emergencyContactPhone),
      )
    : (state.profile?.emergencyContact ?? '');
  const resolvedSeatPref: SeatPref =
    passengerProfile?.preferences?.seatPreference === 'WINDOW' ||
    passengerProfile?.preferences?.seatPreference === 'FRONT'
      ? passengerProfile.preferences.seatPreference
      : 'ANY';
  const resolvedSmsAlerts =
    typeof passengerProfile?.preferences?.smsAlertsEnabled === 'boolean'
      ? passengerProfile.preferences.smsAlertsEnabled
      : true;

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(resolvedName);
  const [campus, setCampus] = useState(resolvedCampus);
  const [studentId, setStudentId] = useState(resolvedStudentId);
  const [emergencyContactName, setEmergencyContactName] =
    useState(resolvedEmergencyName);
  const [emergencyContact, setEmergencyContact] =
    useState(resolvedEmergencyPhone);
  const [seatPreference, setSeatPreference] =
    useState<SeatPref>(resolvedSeatPref);
  const [smsAlertsEnabled, setSmsAlertsEnabled] =
    useState<boolean>(resolvedSmsAlerts);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editing) return;
    setFullName(resolvedName);
    setCampus(resolvedCampus);
    setStudentId(resolvedStudentId);
    setEmergencyContactName(resolvedEmergencyName);
    setEmergencyContact(resolvedEmergencyPhone);
    setSeatPreference(resolvedSeatPref);
    setSmsAlertsEnabled(resolvedSmsAlerts);
  }, [
    editing,
    resolvedCampus,
    resolvedEmergencyName,
    resolvedEmergencyPhone,
    resolvedName,
    resolvedSeatPref,
    resolvedSmsAlerts,
    resolvedStudentId,
  ]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    setSuccessMsg(null);

    const validation = validateProfileSetup({
      fullName,
      email: user?.email,
      phoneNumber: resolvedPhone,
      phoneVerified: Boolean(user?.phoneNumberVerified),
      role: 'PASSENGER',
      campus,
      studentId,
      emergencyContactName,
      emergencyContact,
    });

    if (!validation.success || !validation.data) {
      setFieldErrors(validation.fieldErrors);
      setFormError(
        validation.formError ??
          'Please fix the highlighted fields before saving.',
      );
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const updatedUser = await webApiClient.users.updateMe({
        name: validation.data.fullName,
      });

      const emergencyDigits = normalizeIndianPhoneDigits(
        validation.data.emergencyContact ?? '',
      );
      const updatedPassenger = await webApiClient.passengers.updateMe({
        emergencyContactName: validation.data.emergencyContactName,
        emergencyContactPhone: `+91${emergencyDigits}`,
        preferences: {
          ...(passengerProfile?.preferences ?? {}),
          campus: validation.data.campus,
          ...(validation.data.studentId
            ? { studentId: validation.data.studentId }
            : {}),
          seatPreference,
          smsAlertsEnabled,
        },
      });

      saveCompletedProfile(validation.data, {
        user: updatedUser,
        passengerProfile: updatedPassenger,
      });
      void refreshServerSession();
      setEditing(false);
      setSuccessMsg('Passenger profile changes saved to server.');
    } catch (err) {
      // Preserve unsaved user-entered values on recoverable network/server failure
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to save passenger profile changes. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className={commonStyles.card}
      aria-labelledby="passenger-profile-details-heading"
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2
            id="passenger-profile-details-heading"
            style={{
              margin: 0,
              fontSize: '1.05rem',
              fontWeight: 800,
              color: '#11152f',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span>Commute &amp; Safety Details</span>
            {passengerProfile?.isProfileCompleted ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#137947',
                  backgroundColor: '#e8faef',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                <ShieldCheck size={13} aria-hidden="true" />
                Verified Profile
              </span>
            ) : null}
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#777b9b' }}>
            Synced with ISHAARA backend (`/api/v1/passengers/me` and `/users/me`).
          </p>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={() => {
              setSuccessMsg(null);
              setFormError(null);
              setFieldErrors({});
              setEditing(true);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '12px',
              border: '1px solid #d5d9f2',
              backgroundColor: '#f6f7ff',
              color: '#4035f5',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <Edit3 size={15} aria-hidden="true" />
            <span>Edit Details</span>
          </button>
        ) : null}
      </div>

      <ErrorMessage message={formError} />

      {successMsg ? (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '12px',
            padding: '10px 12px',
            borderRadius: '12px',
            backgroundColor: '#e8faef',
            color: '#137947',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {!editing ? (
        <dl
          style={{
            margin: 0,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <dt style={{ fontSize: '0.75rem', fontWeight: 700, color: '#777b9b' }}>
              Campus / Hub
            </dt>
            <dd style={{ margin: '2px 0 0', fontWeight: 700, color: '#11152f' }}>
              {resolvedCampus || 'Not set'}
            </dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.75rem', fontWeight: 700, color: '#777b9b' }}>
              Student ID
            </dt>
            <dd style={{ margin: '2px 0 0', fontWeight: 700, color: '#11152f' }}>
              {resolvedStudentId || 'Optional — not set'}
            </dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.75rem', fontWeight: 700, color: '#777b9b' }}>
              Emergency Contact
            </dt>
            <dd style={{ margin: '2px 0 0', fontWeight: 700, color: '#11152f' }}>
              {resolvedEmergencyName
                ? `${resolvedEmergencyName} (${resolvedEmergencyPhone || 'No number'})`
                : 'Not set'}
            </dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.75rem', fontWeight: 700, color: '#777b9b' }}>
              Seat &amp; SMS Preferences
            </dt>
            <dd style={{ margin: '2px 0 0', fontWeight: 700, color: '#11152f' }}>
              {resolvedSeatPref} seat · SMS {resolvedSmsAlerts ? 'Enabled' : 'Off'}
            </dd>
          </div>
        </dl>
      ) : (
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }} noValidate>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', fontWeight: 700, color: '#343a59' }}>
              Full Name *
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2', fontWeight: 600 }}
                required
              />
              {fieldErrors.fullName ? (
                <span style={{ color: '#c62828', fontSize: '0.75rem' }}>{fieldErrors.fullName}</span>
              ) : null}
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', fontWeight: 700, color: '#343a59' }}>
              College / Campus *
              <select
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2', fontWeight: 600, backgroundColor: '#ffffff' }}
              >
                {CAMPUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {fieldErrors.campus ? (
                <span style={{ color: '#c62828', fontSize: '0.75rem' }}>{fieldErrors.campus}</span>
              ) : null}
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', fontWeight: 700, color: '#343a59' }}>
              Student ID (Optional)
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. SRGI2025"
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2', fontWeight: 600 }}
              />
              {fieldErrors.studentId ? (
                <span style={{ color: '#c62828', fontSize: '0.75rem' }}>{fieldErrors.studentId}</span>
              ) : null}
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', fontWeight: 700, color: '#343a59' }}>
              Emergency Contact Name *
              <input
                type="text"
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                placeholder="e.g. Rajesh Sharma"
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2', fontWeight: 600 }}
                required
              />
              {fieldErrors.emergencyContactName ? (
                <span style={{ color: '#c62828', fontSize: '0.75rem' }}>
                  {fieldErrors.emergencyContactName}
                </span>
              ) : null}
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', fontWeight: 700, color: '#343a59' }}>
              Emergency Contact Phone *
              <input
                type="tel"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="+91 91234 56789"
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2', fontWeight: 600 }}
                required
              />
              {fieldErrors.emergencyContact ? (
                <span style={{ color: '#c62828', fontSize: '0.75rem' }}>
                  {fieldErrors.emergencyContact}
                </span>
              ) : null}
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', fontWeight: 700, color: '#343a59' }}>
              Seat Preference
              <select
                value={seatPreference}
                onChange={(e) => setSeatPreference(e.target.value as SeatPref)}
                style={{ height: '42px', padding: '0 12px', borderRadius: '10px', border: '1px solid #d5d9f2', fontWeight: 600, backgroundColor: '#ffffff' }}
              >
                <option value="ANY">Any Available Seat</option>
                <option value="WINDOW">Window Seat</option>
                <option value="FRONT">Front Seat</option>
              </select>
            </label>
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 600, color: '#343a59' }}>
            <input
              type="checkbox"
              checked={smsAlertsEnabled}
              onChange={(e) => setSmsAlertsEnabled(e.target.checked)}
            />
            Receive SMS booking &amp; safety alerts
          </label>

          {submitting ? <LoadingState compact label="Saving passenger profile..." /> : null}

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              disabled={submitting}
              className={commonStyles.primaryCta}
              style={{ flex: '1 1 180px' }}
            >
              <Save size={16} aria-hidden="true" />
              <span>{submitting ? 'Saving...' : 'Save Profile'}</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setEditing(false);
                setFormError(null);
                setFieldErrors({});
              }}
              style={{
                flex: '0 0 auto',
                minHeight: '48px',
                padding: '0 18px',
                borderRadius: '14px',
                border: '1px solid #d5d9f2',
                backgroundColor: '#ffffff',
                color: '#343a59',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <X size={16} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

