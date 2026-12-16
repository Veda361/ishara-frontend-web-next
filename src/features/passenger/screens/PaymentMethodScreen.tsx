'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CreditCard,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { createIdempotencyKey } from '@ishaara/api-client';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { useAuthSession } from '@/features/auth/hooks/useAuthSession';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import {
  formatCurrencyInr,
  loadRazorpayCheckoutScript,
  type RazorpayCheckoutHandlerResponse,
} from '../services/passengerService';

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, cb: (payload: { error?: { description?: string } }) => void) => void;
}

export function PaymentMethodScreen({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { user } = useAuthSession();
  const {
    getBookingById,
    refreshBookingById,
    createPaymentOrder,
    verifyRazorpayPayment,
    pollPaymentAndBooking,
  } = usePassenger();

  const [processing, setProcessing] = useState(false);
  const [polling, setPolling] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isPendingState, setIsPendingState] = useState(false);
  const [activePaymentId, setActivePaymentId] = useState<string | null>(null);
  const [orderIdempotencyKey] = useState(() => createIdempotencyKey('pay'));

  useEffect(() => {
    if (!guard.authorized) return;
    const controller = new AbortController();
    void refreshBookingById(bookingId, controller.signal);
    return () => controller.abort();
  }, [guard.authorized, bookingId, refreshBookingById]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Booking Checkout" />;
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
                Transaction {booking.transactionId ?? booking.latestPayment?.id} is verified.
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
  const canPayNow = booking.backendStatus === 'ACCEPTED';

  const handlePollStatus = async () => {
    setPolling(true);
    const paymentIdToCheck = activePaymentId ?? booking.latestPayment?.id;
    const updated = paymentIdToCheck
      ? await pollPaymentAndBooking(paymentIdToCheck, booking.id)
      : null;
    await refreshBookingById(booking.id);
    setPolling(false);

    if (updated?.status === 'CAPTURED') {
      router.push(APP_ROUTES.passenger.paymentSuccess(booking.id));
    } else if (updated?.status === 'FAILED') {
      setIsPendingState(false);
      setStatusError(updated.failureReason ?? 'Payment failed at gateway.');
    }
  };

  const handleStartRazorpayCheckout = async () => {
    if (processing || !canPayNow) return;
    setProcessing(true);
    setStatusError(null);
    setIsPendingState(false);

    const orderRes = await createPaymentOrder(booking.id, orderIdempotencyKey);
    if (!orderRes.ok || !orderRes.order) {
      setProcessing(false);
      setStatusError(orderRes.errorMessage ?? 'Unable to initialize payment order.');
      return;
    }

    const order = orderRes.order;
    setActivePaymentId(order.id);

    if (order.status === 'CAPTURED') {
      await refreshBookingById(booking.id);
      setProcessing(false);
      router.push(APP_ROUTES.passenger.paymentSuccess(booking.id));
      return;
    }

    const publicKey = order.checkout?.publicKey;
    if (order.isMock || order.providerName !== 'razorpay' || !publicKey) {
      setProcessing(false);
      setIsPendingState(true);
      setStatusError(
        'Razorpay checkout public key or gateway configuration is unavailable. Synthetic browser confirmation is disabled.',
      );
      return;
    }

    try {
      await loadRazorpayCheckoutScript();
    } catch (err) {
      setProcessing(false);
      setStatusError(
        err instanceof Error
          ? err.message
          : 'Unable to load Razorpay Checkout.',
      );
      return;
    }

    const RazorpayCtor = (
      window as unknown as {
        Razorpay?: new (opts: Record<string, unknown>) => RazorpayCheckoutInstance;
      }
    ).Razorpay;

    if (!RazorpayCtor) {
      setProcessing(false);
      setStatusError('Razorpay SDK unavailable in browser.');
      return;
    }

    const rzp = new RazorpayCtor({
      key: publicKey,
      amount: order.amountMinorUnits,
      currency: order.currency,
      name: 'ISHAARA',
      description: `${booking.pickupName} → ${booking.destinationName}`,
      order_id: order.providerOrderId,
      prefill: {
        name: user?.name ?? '',
        email: user?.email ?? '',
        contact: user?.phoneNumber ?? '',
      },
      notes: {
        bookingId: booking.id,
        paymentId: order.id,
      },
      theme: {
        color: '#4035f5',
      },
      handler: async (response: RazorpayCheckoutHandlerResponse) => {
        setIsPendingState(true);
        const verifyRes = await verifyRazorpayPayment({
          bookingId: booking.id,
          paymentId: order.id,
          providerOrderId: response.razorpay_order_id,
          providerPaymentId: response.razorpay_payment_id,
          signature: response.razorpay_signature,
        });

        setProcessing(false);
        if (verifyRes.ok && verifyRes.status === 'PAID') {
          router.push(APP_ROUTES.passenger.paymentSuccess(booking.id));
          return;
        }

        setIsPendingState(verifyRes.status === 'PENDING');
        setStatusError(
          verifyRes.errorMessage ??
            'Gateway callback received; awaiting authoritative backend payment capture.',
        );
      },
      modal: {
        ondismiss: () => {
          setProcessing(false);
          setIsPendingState(true);
          setStatusError(
            'Checkout closed before completion. Use Check Status if you completed UPI/card payment.',
          );
        },
      },
    });

    rzp.on('payment.failed', (failure) => {
      setProcessing(false);
      setIsPendingState(false);
      setStatusError(
        failure?.error?.description ?? 'Payment failed inside Razorpay Checkout.',
      );
    });

    rzp.open();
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
                <h1 className={commonStyles.pageTitle}>Razorpay Checkout</h1>
                <p className={commonStyles.pageSubtitle}>
                  Server-verified order creation &amp; cryptographic signature capture
                </p>
              </div>
            </div>
          </div>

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
                    {booking.driverName} · Status: {booking.backendStatus}
                  </p>
                </div>
              </div>
              <span className={commonStyles.pillAmber}>
                {booking.backendStatus}
              </span>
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
                  {formatCurrencyInr(totalAmount, 2)}
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#777b9b' }}>
                  Authoritative Total ({booking.fareBreakdown.currency})
                </p>
              </div>
            </div>
          </section>

          {!canPayNow ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              Checkout is only enabled when booking status is ACCEPTED (current: {booking.backendStatus}).
            </div>
          ) : null}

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
                {isPendingState ? 'Payment Pending Verification' : 'Payment Notice'}
              </strong>
              <span>{statusError}</span>
            </div>
          ) : null}

          <section className={commonStyles.card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  backgroundColor: '#eef0ff',
                  color: '#4035f5',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <CreditCard size={20} aria-hidden="true" />
              </span>
              <div>
                <strong style={{ display: 'block', color: '#11152f' }}>
                  Razorpay Sandbox / Hosted Checkout
                </strong>
                <span style={{ fontSize: '0.8125rem', color: '#777b9b' }}>
                  Supports UPI, Cards, Wallets &amp; Net Banking inside Razorpay Checkout.
                </span>
              </div>
            </div>
          </section>

          <div
            className={commonStyles.softLavenderCard}
            style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
          >
            <ShieldCheck size={20} color="#4035f5" style={{ flexShrink: 0 }} aria-hidden="true" />
            <div>
              <strong style={{ display: 'block', fontSize: '0.875rem', color: '#11152f' }}>
                Backend-Authoritative Settlement
              </strong>
              <span style={{ fontSize: '0.8125rem', color: '#5d6480' }}>
                Payment confirmation succeeds only after server-side Razorpay signature verification or signed webhook capture.
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={processing || !canPayNow}
            onClick={() => void handleStartRazorpayCheckout()}
            className={commonStyles.primaryCta}
          >
            <Lock size={16} aria-hidden="true" />
            <span>
              {processing
                ? 'Processing Checkout...'
                : `Pay ${formatCurrencyInr(totalAmount, 2)} via Razorpay`}
            </span>
          </button>

          {activePaymentId || booking.latestPayment ? (
            <button
              type="button"
              disabled={polling}
              onClick={() => void handlePollStatus()}
              className={commonStyles.outlineCta}
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>
                {polling
                  ? 'Checking Payment Status...'
                  : 'Refresh Authoritative Payment Status'}
              </span>
            </button>
          ) : null}
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}
