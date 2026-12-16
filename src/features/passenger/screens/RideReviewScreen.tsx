'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageSquare,
  Route,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { REVIEW_FEEDBACK_TAGS } from '../data/campusCatalog';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { passengerService } from '../services/passengerService';
import type { RatingDto } from '../types';

const SENTIMENTS: Record<number, string> = {
  1: 'Needs Improvement',
  2: 'Below Average',
  3: 'Okay Ride',
  4: 'Great Ride!',
  5: 'Outstanding Ride!',
};

const TAG_ICONS: Record<string, typeof ShieldCheck> = {
  'Safe Driving': ShieldCheck,
  'On Time': Clock,
  Polite: Smile,
  'Clean Vehicle': Sparkles,
  'Good Route': Route,
};

export function RideReviewScreen({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { getBookingById, refreshBookingById, submitReview } = usePassenger();

  const [rating, setRating] = useState(4);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Safe Driving']);
  const [comment, setComment] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [existingRating, setExistingRating] = useState<RatingDto | null>(null);

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    void refreshBookingById(bookingId, controller.signal);
    void passengerService
      .getBookingRatings(bookingId, controller.signal)
      .then((ratings) => {
        if (controller.signal.aborted) return;
        const passengerRating = ratings.find(
          (r) => r.direction === 'PASSENGER_TO_DRIVER',
        );
        if (passengerRating) {
          setExistingRating(passengerRating);
        }
      });
    return () => controller.abort();
  }, [guard.authorized, bookingId, refreshBookingById]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Rate Your Ride" />;
  }

  const booking = getBookingById(bookingId);
  if (!booking) {
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <h1 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800 }}>
                Ride Not Found
              </h1>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '240px', margin: '0 auto' }}
              >
                Back to My Rides
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  if (booking.backendStatus !== 'COMPLETED') {
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <h1 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800 }}>
                Ride Not Yet Completed
              </h1>
              <p style={{ margin: '0 0 18px', color: '#777b9b' }}>
                Ratings can only be submitted after your trip finishes (current status: {booking.backendStatus}).
              </p>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '240px', margin: '0 auto' }}
              >
                Back to My Rides
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  if (booking.reviewSubmitted || existingRating) {
    const scoreShown = existingRating?.score ?? booking.reviewRating ?? rating;
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <CheckCircle2 size={44} color="#16a765" style={{ margin: '0 auto 10px' }} aria-hidden="true" />
              <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 800 }}>
                Thank You for Rating!
              </h1>
              <p style={{ margin: '0 0 18px', color: '#777b9b' }}>
                You rated {booking.driverName} ({booking.serviceName}) {scoreShown}/5 stars.
                Duplicate reviews for this booking are blocked by the server.
              </p>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '240px', margin: '0 auto' }}
              >
                Return to My Rides
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);
    const res = await submitReview({
      bookingId: booking.id,
      rating,
      tags: selectedTags,
      comment,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.error ?? 'Could not submit review.');
      return;
    }

    router.push(APP_ROUTES.passenger.myRides);
  };

  return (
    <PassengerAppShell activeTab="my-rides">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.myRides)}
                className={commonStyles.backBtn}
                aria-label="Back to My Rides"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <h1 className={commonStyles.pageTitle}>How was your ride?</h1>
            </div>
          </div>

          <form onSubmit={handleSubmit} className={commonStyles.card} style={{ textAlign: 'center', padding: '24px 20px' }}>
            {/* Driver Header */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '18px',
              }}
            >
              <Image
                src={booking.driverAvatar}
                alt={booking.driverName}
                width={80}
                height={80}
                style={{
                  borderRadius: '999px',
                  objectFit: 'cover',
                  border: '3px solid #eef0ff',
                }}
              />
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#11152f' }}>
                  {booking.driverName}
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.875rem', color: '#777b9b' }}>
                  {booking.serviceName}
                </p>
              </div>
            </div>

            {/* Interactive 1-5 Star Selector */}
            <div
              className={commonStyles.softLavenderCard}
              style={{ backgroundColor: '#fafaff', marginBottom: '18px' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: '10px',
                  marginBottom: '8px',
                }}
                role="radiogroup"
                aria-label="Star rating from 1 to 5"
              >
                {[1, 2, 3, 4, 5].map((starNum) => {
                  const filled = starNum <= rating;
                  return (
                    <button
                      key={starNum}
                      type="button"
                      role="radio"
                      aria-checked={rating === starNum}
                      aria-label={`${starNum} star${starNum > 1 ? 's' : ''}`}
                      onClick={() => setRating(starNum)}
                      style={{
                        border: 0,
                        background: 'transparent',
                        padding: '4px',
                        cursor: 'pointer',
                      }}
                    >
                      <Star
                        size={34}
                        fill={filled ? '#f59e0b' : 'none'}
                        color={filled ? '#f59e0b' : '#cbd5e1'}
                      />
                    </button>
                  );
                })}
              </div>

              <p style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800, color: '#11152f' }}>
                {SENTIMENTS[rating]}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
                Your feedback helps us improve Ishaara for everyone.
              </p>
            </div>

            {errorMessage ? (
              <div className={commonStyles.feedbackBannerError} role="alert" style={{ marginBottom: '14px', textAlign: 'left' }}>
                {errorMessage}
              </div>
            ) : null}

            {/* Feedback Tags */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '8px',
                marginBottom: '18px',
              }}
              aria-label="Ride highlights"
            >
              {REVIEW_FEEDBACK_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                const TagIcon = TAG_ICONS[tag] ?? ShieldCheck;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '12px',
                      border: active
                        ? '1.5px solid #4035f5'
                        : '1px solid #e6e8f6',
                      backgroundColor: active ? '#f2f3ff' : '#ffffff',
                      color: active ? '#3025d9' : '#11152f',
                      fontSize: '0.84375rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      cursor: 'pointer',
                    }}
                  >
                    <TagIcon size={15} color={active ? '#4035f5' : '#777b9b'} aria-hidden="true" />
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>

            {/* Optional Written Comment + Character Counter */}
            <div
              style={{
                textAlign: 'left',
                borderRadius: '14px',
                border: '1px solid #e6e8f6',
                backgroundColor: '#fafbff',
                padding: '12px 14px',
                marginBottom: '18px',
              }}
            >
              <label
                htmlFor="ride-review-comment"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontSize: '0.84375rem',
                  fontWeight: 700,
                  color: '#777b9b',
                  marginBottom: '6px',
                }}
              >
                <MessageSquare size={15} aria-hidden="true" />
                <span>Share your experience (optional)</span>
              </label>
              <textarea
                id="ride-review-comment"
                rows={3}
                maxLength={200}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a brief review about cleanliness, punctuality, or driving..."
                style={{
                  width: '100%',
                  border: 0,
                  background: 'transparent',
                  fontFamily: 'inherit',
                  fontSize: '0.9rem',
                  color: '#11152f',
                  resize: 'vertical',
                  outline: 'none',
                }}
              />
              <div style={{ textAlign: 'right', fontSize: '0.75rem', fontWeight: 700, color: '#777b9b' }}>
                {comment.length}/200
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="submit"
                disabled={submitting}
                className={commonStyles.primaryCta}
              >
                {submitting ? 'Submitting Review...' : 'Submit Review'}
              </button>
              <Link
                href={APP_ROUTES.passenger.myRides}
                className={commonStyles.outlineCta}
              >
                Skip for Now
              </Link>
            </div>
          </form>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

