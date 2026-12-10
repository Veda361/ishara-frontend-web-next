'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Banknote,
  Building2,
  ChevronRight,
  Clock,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Star,
  Wallet,
} from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { formatCurrencyInr } from '../services/passengerService';
import type { PaymentMethodOption } from '../types';

export function PaymentMethodScreen({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const {
    walletBalanceInr,
    getBookingById,
    processBookingPayment,
  } = usePassenger();

  const [selectedMethod, setSelectedMethod] =
    useState<PaymentMethodOption>('UPI');
  const [processing, setProcessing] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isPendingState, setIsPendingState] = useState(false);
  const [qaOutcome, setQaOutcome] = useState<'SUCCESS' | 'PENDING' | 'FAILED'>(
    'SUCCESS',
  );

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Payment Method" />;
  }

  const booking = getBookingById(bookingId);
  if (!booking) {
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '32px' }}>
              <h1 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800 }}>
                Booking Not Found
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

  if (booking.paymentStatus === 'PAID') {
    return (
      <PassengerAppShell activeTab="my-rides">
        <main className={commonStyles.main}>
          <PageContainer className={commonStyles.container}>
            <section className={commonStyles.card} style={{ textAlign: 'center', padding: '28px' }}>
              <h1 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: 800 }}>
                Already Paid &amp; Confirmed
              </h1>
              <p style={{ margin: '0 0 16px', color: '#777b9b' }}>
                Transaction {booking.transactionId} is already verified.
              </p>
              <Link
                href={APP_ROUTES.passenger.paymentSuccess(booking.id)}
                className={commonStyles.primaryCta}
                style={{ maxWidth: '260px', margin: '0 auto' }}
              >
                View Payment Receipt
              </Link>
            </section>
          </PageContainer>
        </main>
      </PassengerAppShell>
    );
  }

  const totalAmount = booking.fareBreakdown.totalInr;

  const methods: readonly {
    id: PaymentMethodOption;
    title: string;
    subtitle: string;
    icon: typeof Smartphone;
    iconColor: string;
  }[] = [
    {
      id: 'UPI',
      title: 'UPI',
      subtitle: 'Pay using any UPI app',
      icon: Smartphone,
      iconColor: '#16a765',
    },
    {
      id: 'WALLET',
      title: 'Wallet',
      subtitle: `Available balance: ${formatCurrencyInr(walletBalanceInr, 2)}`,
      icon: Wallet,
      iconColor: '#4035f5',
    },
    {
      id: 'CARD',
      title: 'Debit / Credit Card',
      subtitle: 'Visa, Mastercard, RuPay (gateway hosted — card details not stored locally)',
      icon: CreditCard,
      iconColor: '#2563eb',
    },
    {
      id: 'NET_BANKING',
      title: 'Net Banking',
      subtitle: 'All major banks',
      icon: Building2,
      iconColor: '#3025d9',
    },
    {
      id: 'CASH',
      title: 'Pay with Cash',
      subtitle: 'Pay directly to driver (when cash option is enabled)',
      icon: Banknote,
      iconColor: '#16a765',
    },
  ];

  const handlePay = async () => {
    if (processing) return;
    setProcessing(true);
    setStatusError(null);
    setIsPendingState(false);

    const res = await processBookingPayment(
      booking.id,
      selectedMethod,
      qaOutcome,
    );
    setProcessing(false);

    if (res.status === 'PENDING') {
      setIsPendingState(true);
      setStatusError(
        res.errorMessage ?? 'Payment confirmation is pending verification.',
      );
      return;
    }

    if (!res.ok || res.status !== 'PAID') {
      setStatusError(res.errorMessage ?? 'Payment verification failed.');
      return;
    }

    router.push(APP_ROUTES.passenger.paymentSuccess(booking.id));
  };

  return (
    <PassengerAppShell activeTab="my-rides">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() =>
                  router.push(APP_ROUTES.passenger.fare(booking.id))
                }
                className={commonStyles.backBtn}
                aria-label="Back to Fare Details"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <div>
                <h1 className={commonStyles.pageTitle}>Payment Method</h1>
                <p className={commonStyles.pageSubtitle}>
                  Backend-verified payment flow (Demo payment adapter)
                </p>
              </div>
            </div>
          </div>

          {/* Ride Summary Header */}
          <section className={commonStyles.card}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Image
                  src={booking.vehicleImage}
                  alt={booking.serviceName}
                  width={62}
                  height={44}
                  style={{ borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }}
                />
                <div>
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                    {booking.serviceName}
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
                    {booking.driverName} •{' '}
                    <Star size={12} fill="#f59e0b" color="#f59e0b" style={{ verticalAlign: 'middle' }} />{' '}
                    {booking.driverRating.toFixed(1)} ({booking.reviewCount})
                  </p>
                </div>
              </div>
              <span className={commonStyles.pillAmber}>Upcoming</span>
            </div>

            <div
              style={{
                marginTop: '12px',
                paddingTop: '10px',
                borderTop: '1px solid #eef0fa',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <p style={{ margin: 0, fontWeight: 800 }}>
                  {booking.pickupName} → {booking.destinationName}
                </p>
                <p style={{ margin: 0, fontSize: '0.8125rem', color: '#777b9b' }}>
                  {booking.dateLabel} • {booking.departureTimeRangeLabel}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                  {formatCurrencyInr(totalAmount)}
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  Total Fare
                </p>
              </div>
            </div>
          </section>

          {statusError ? (
            <div
              className={
                isPendingState
                  ? commonStyles.feedbackBannerInfo
                  : commonStyles.feedbackBannerError
              }
              role="alert"
            >
              <strong style={{ display: 'block', marginBottom: '2px' }}>
                {isPendingState ? 'Payment Pending' : 'Payment Failed'}
              </strong>
              <span>{statusError}</span>
            </div>
          ) : null}

          {/* Select Payment Method */}
          <section>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.125rem', fontWeight: 800 }}>
              Select Payment Method
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {methods.map((method) => {
                const Icon = method.icon;
                const active = selectedMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => {
                      setSelectedMethod(method.id);
                      setStatusError(null);
                    }}
                    aria-pressed={active}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '14px 16px',
                      borderRadius: '16px',
                      border: active
                        ? '2px solid #4035f5'
                        : '1px solid #e6e8f6',
                      backgroundColor: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '999px',
                          border: active
                            ? '6px solid #4035f5'
                            : '2px solid #cbd5e1',
                          backgroundColor: '#ffffff',
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      />
                      <span
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '10px',
                          backgroundColor: '#f2f3ff',
                          color: method.iconColor,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={18} aria-hidden="true" />
                      </span>
                      <div>
                        <strong style={{ display: 'block', color: '#11152f' }}>
                          {method.title}
                        </strong>
                        <span style={{ fontSize: '0.8125rem', color: '#777b9b' }}>
                          {method.subtitle}
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={16} color="#777b9b" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </section>

          <div
            className={commonStyles.softLavenderCard}
            style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
          >
            <ShieldCheck size={20} color="#4035f5" style={{ flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong style={{ display: 'block', fontSize: '0.875rem', color: '#11152f' }}>
                Verified Checkout Flow
              </strong>
              <span style={{ fontSize: '0.8125rem', color: '#5d6480' }}>
                Final amounts and payment status are verified server-side; raw card
                numbers are never stored in browser storage.
              </span>
            </div>
          </div>

          {/* QA Payment Simulation Controls */}
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '14px',
              backgroundColor: '#ffffff',
              border: '1px dashed #d5d9f2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              fontSize: '0.78rem',
              color: '#777b9b',
            }}
          >
            <span>
              <Clock size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              Preview Gateway Outcome (Demo Adapter):
            </span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(
                [
                  ['SUCCESS', 'Verify Success'],
                  ['PENDING', 'Simulate Pending'],
                  ['FAILED', 'Simulate Failure'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setQaOutcome(mode)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1px solid #d5dafc',
                    backgroundColor: qaOutcome === mode ? '#4035f5' : '#f7f8ff',
                    color: qaOutcome === mode ? '#ffffff' : '#3025d9',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={processing}
            onClick={() => void handlePay()}
            className={commonStyles.primaryCta}
          >
            <Lock size={16} aria-hidden="true" />
            <span>
              {processing
                ? 'Verifying Payment...'
                : `Pay ${formatCurrencyInr(totalAmount, 2)}`}
            </span>
          </button>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

