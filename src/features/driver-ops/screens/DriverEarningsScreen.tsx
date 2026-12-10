'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Car,
  ChevronRight,
  Clock,
  Download,
  GraduationCap,
  Info,
  Route,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { PageContainer } from '@/components/common/PageContainer';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import {
  getDriverResumeDestination,
  useDriverOnboarding,
} from '@/features/driver-onboarding/hooks/useDriverOnboarding';
import { DriverAppShell } from '@/features/driver/components/DriverAppShell';
import commonStyles from '../components/DriverOpsCommon.module.css';
import { EarningsDonutChart } from '../components/EarningsDonutChart';
import { EarningsOverviewChart } from '../components/EarningsOverviewChart';
import { MOCK_EARNINGS_CHART_SERIES } from '../data/mockDriverOpsData';
import { useDriverOps } from '../hooks/useDriverOps';
import {
  buildEarningsCsvContent,
  formatInr,
  getRangeDataset,
  validateEarningsDatasetIntegrity,
} from '../services/driverOpsService';
import type {
  EarningsChartGranularity,
  EarningsDateRange,
} from '../types';
import styles from './DriverEarningsScreen.module.css';

export function DriverEarningsScreen() {
  const guard = useAuthGuard({
    minStep: 'OTP_VERIFIED',
    requiredRole: 'DRIVER_CONDUCTOR',
  });
  const { data: driverData } = useDriverOnboarding();
  const { capabilities, acceptedRequests } = useDriverOps();

  const [dateRange, setDateRange] = useState<EarningsDateRange>('THIS_WEEK');
  const [granularity, setGranularity] =
    useState<EarningsChartGranularity>('WEEK');
  const [customStart, setCustomStart] = useState('2026-09-14');
  const [customEnd, setCustomEnd] = useState('2026-09-28');
  const [exportNote, setExportNote] = useState<string | null>(null);

  const dataset = useMemo(
    () => getRangeDataset(dateRange, acceptedRequests.length),
    [dateRange, acceptedRequests.length],
  );
  const integrity = useMemo(
    () => validateEarningsDatasetIntegrity(dataset),
    [dataset],
  );

  if (!guard.authorized) {
    return (
      <AuthRouteGate guard={guard} targetName="Driver Earnings Dashboard" />
    );
  }

  const isAgency = capabilities.driverType === 'AGENCY';
  const canViewFinancials =
    capabilities.canViewPersonalEarnings ||
    capabilities.canViewAgencySettlements;
  const driverName = driverData.basicDetails.fullName || 'Rajesh Kumar';

  const handleDownloadCsv = () => {
    const csv = buildEarningsCsvContent(
      dataset,
      driverName,
      capabilities.driverType,
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `ishaara-driver-earnings-${dateRange.toLowerCase()}.csv`;
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportNote(
      `Downloaded ${filename} (${formatInr(dataset.totalInr)} mock summary).`,
    );
  };

  return (
    <DriverAppShell activeTab="earnings">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Header */}
          <div className={styles.headerBar}>
            <div className={styles.headerLeft}>
              <Link
                href={APP_ROUTES.driver.profile}
                className={commonStyles.backCircleBtn}
                aria-label="Back to Driver Profile"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </Link>
              <div>
                <h1 className={styles.heading}>Earnings</h1>
                <p className={styles.subtitle}>
                  Track your income and trip details (Mock financial preview).
                </p>
              </div>
            </div>

            <select
              aria-label="Select earnings date range"
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value as EarningsDateRange);
                setExportNote(null);
              }}
              className={styles.rangeSelect}
            >
              <option value="THIS_WEEK">This Week</option>
              <option value="THIS_MONTH">This Month</option>
              <option value="CUSTOM_RANGE">Custom Range</option>
            </select>
          </div>

          {dateRange === 'CUSTOM_RANGE' ? (
            <div
              className={commonStyles.statusFeedbackInfo}
              role="region"
              aria-label="Custom date range selector"
            >
              <span>Custom Date Filter (Demo Data):</span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  type="date"
                  aria-label="Start date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  style={{ padding: '4px 8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <input
                  type="date"
                  aria-label="End date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  style={{ padding: '4px 8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>
          ) : null}

          {!canViewFinancials ? (
            <section className={commonStyles.restrictionBanner} role="alert">
              <h2 className={commonStyles.restrictionTitle}>
                {isAgency
                  ? 'Agency Settlement Access Locked'
                  : 'Personal Earnings Access Locked'}
              </h2>
              <p className={commonStyles.restrictionText}>
                {capabilities.restrictionReason}
              </p>
              <div>
                <PrimaryButton
                  href={getDriverResumeDestination(driverData)}
                  variant="driver"
                  size="md"
                >
                  Open Status Checklist
                </PrimaryButton>
              </div>
            </section>
          ) : (
            <>
              {/* Hero Summary Card */}
              <section className={styles.heroCard}>
                <div className={styles.heroLeft}>
                  <p className={styles.heroEyebrow}>
                    {isAgency
                      ? 'Authorized Agency Payout (Mock)'
                      : 'Total Earnings (Mock)'}
                  </p>
                  <div className={styles.amountRow}>
                    <h2 className={styles.bigAmount}>
                      {formatInr(dataset.totalInr)}
                    </h2>
                    <span className={styles.growthPill}>
                      <TrendingUp size={14} aria-hidden="true" />
                      <span>{dataset.percentChangeLabel}</span>
                    </span>
                  </div>
                  <p className={styles.ridesSub}>
                    {dataset.completedRides} completed rides
                  </p>
                </div>

                <div className={styles.heroArt}>
                  <Image
                    src="/images/driver/voice-driver-bus.png"
                    alt="ISHAARA driver and shuttle illustration"
                    fill
                    sizes="220px"
                    style={{ objectFit: 'cover' }}
                  />
                </div>
              </section>

              {/* Operating Mode Payout Context */}
              <div className={commonStyles.statusFeedbackInfo}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  {isAgency ? (
                    <Building2 size={17} aria-hidden="true" />
                  ) : (
                    <Wallet size={17} aria-hidden="true" />
                  )}
                  <span>
                    {isAgency
                      ? `Agency Settlement Mode (${driverData.agencySelection?.agencyName ?? 'Approved Agency'}) — Displays authorized agency payout fixtures only; no assumed commission rules.`
                      : 'Individual Payout Mode — Personal ride receipts and bonus summary (Mock figures for demonstration).'}
                  </span>
                </span>
              </div>

              {/* Performance Metrics Strip */}
              <section
                className={styles.metricsStrip}
                aria-label="Performance metrics"
              >
                <div className={styles.metricItem}>
                  <span
                    className={styles.metricIcon}
                    style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}
                    aria-hidden="true"
                  >
                    <Car size={17} />
                  </span>
                  <p className={styles.metricVal}>{dataset.completedRides}</p>
                  <p className={styles.metricLbl}>Completed Rides</p>
                </div>

                <div className={styles.metricItem}>
                  <span
                    className={styles.metricIcon}
                    style={{ backgroundColor: '#dbeafe', color: '#1b6ef3' }}
                    aria-hidden="true"
                  >
                    <Clock size={17} />
                  </span>
                  <p className={styles.metricVal}>{dataset.totalDrivingTime}</p>
                  <p className={styles.metricLbl}>Total Driving Time</p>
                </div>

                <div className={styles.metricItem}>
                  <span
                    className={styles.metricIcon}
                    style={{ backgroundColor: '#e0f2fe', color: '#0284c7' }}
                    aria-hidden="true"
                  >
                    <Route size={17} />
                  </span>
                  <p className={styles.metricVal}>{dataset.totalDistanceKm} km</p>
                  <p className={styles.metricLbl}>Total Distance</p>
                </div>

                <div className={styles.metricItem}>
                  <span
                    className={styles.metricIcon}
                    style={{ backgroundColor: '#f3e8ff', color: '#7c3aed' }}
                    aria-hidden="true"
                  >
                    <Users size={17} />
                  </span>
                  <p className={styles.metricVal}>{dataset.totalPassengers}</p>
                  <p className={styles.metricLbl}>Passengers</p>
                </div>
              </section>

              {/* Overview Bar Chart & Donut Breakdown */}
              <div className={styles.chartsGrid}>
                <EarningsOverviewChart
                  granularity={granularity}
                  onGranularityChange={setGranularity}
                  points={MOCK_EARNINGS_CHART_SERIES[granularity]}
                />

                <EarningsDonutChart
                  totalInr={dataset.totalInr}
                  items={dataset.breakdown}
                />
              </div>

              {!integrity.valid ? (
                <div className={commonStyles.restrictionBanner} role="alert">
                  <p className={commonStyles.restrictionText}>
                    Warning: breakdown reconciliation mismatch ({integrity.breakdownSum} vs {dataset.totalInr}).
                  </p>
                </div>
              ) : null}

              {/* Recent Trips */}
              <section className={styles.recentCard} aria-labelledby="recent-trips-heading">
                <div className={styles.recentHeader}>
                  <h2
                    id="recent-trips-heading"
                    style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 800 }}
                  >
                    Recent Trips
                  </h2>
                  <Link
                    href={APP_ROUTES.driver.history}
                    style={{ fontSize: '0.84375rem', fontWeight: 700, color: '#0b46f6' }}
                  >
                    View All
                  </Link>
                </div>

                <div className={styles.recentList}>
                  {dataset.recentTrips.map((trip) => (
                    <Link
                      key={trip.id}
                      href={
                        trip.linkedRequestId
                          ? APP_ROUTES.driver.requestDetails(trip.linkedRequestId)
                          : APP_ROUTES.driver.history
                      }
                      className={styles.recentItem}
                    >
                      <div className={styles.recentLeft}>
                        <Image
                          src={trip.passengerAvatar}
                          alt={trip.passengerName}
                          width={44}
                          height={44}
                          className={styles.avatar}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 800, fontSize: '0.9375rem', color: 'var(--color-ink-primary)' }}>
                              {trip.passengerName}
                            </span>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                backgroundColor: '#eaf2ff',
                                color: '#0b46f6',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                              }}
                            >
                              <GraduationCap size={12} aria-hidden="true" />
                              {trip.passengerRoleLabel}
                            </span>
                          </div>
                          <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-ink-secondary)' }}>
                            {trip.routeLabel}
                          </p>
                          <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                            {trip.dateLabel} • {trip.timeLabel}
                          </p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        <span className={styles.amountBadge}>
                          {formatInr(trip.amountInr)}
                        </span>
                        <ChevronRight size={16} color="#94a3b8" aria-hidden="true" />
                      </div>
                    </Link>
                  ))}
                </div>
              </section>

              {exportNote ? (
                <div className={commonStyles.statusFeedbackOk} role="status">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <Info size={16} aria-hidden="true" />
                    {exportNote}
                  </span>
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleDownloadCsv}
                className={styles.downloadBtn}
              >
                <Download size={18} aria-hidden="true" />
                <span>Download Earnings Report (CSV)</span>
              </button>
            </>
          )}
        </PageContainer>
      </main>
    </DriverAppShell>
  );
}

