import type { DriverType } from '@/features/driver-onboarding/types';
import type {
  DriverNotification,
  EarningsBreakdownItem,
  EarningsDateRange,
  EarningsRangeDataset,
  PassengerRequest,
  TrustedContact,
} from '../types';
import { MOCK_EARNINGS_DATASETS } from '../data/mockDriverOpsData';

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function validateEarningsDatasetIntegrity(
  dataset: EarningsRangeDataset,
): { valid: boolean; breakdownSum: number; percentSum: number } {
  const breakdownSum = dataset.breakdown.reduce(
    (sum: number, item: EarningsBreakdownItem) => sum + item.amountInr,
    0,
  );
  const percentSum = dataset.breakdown.reduce(
    (sum: number, item: EarningsBreakdownItem) => sum + item.percentage,
    0,
  );
  return {
    valid: breakdownSum === dataset.totalInr && percentSum === 100,
    breakdownSum,
    percentSum,
  };
}

export function buildEarningsCsvContent(
  dataset: EarningsRangeDataset,
  driverName: string,
  driverType: DriverType,
): string {
  const escapeCsv = (value: string | number): string => {
    const str = String(value);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replaceAll('"', '""')}"`;
    }
    return str;
  };

  const rows: string[] = [
    'ISHAARA Driver Earnings Report (Demo / Mock Financial Data)',
    `Driver Name,${escapeCsv(driverName)}`,
    `Operating Mode,${escapeCsv(driverType === 'AGENCY' ? 'Agency Settlement Summary' : 'Individual Earnings')}`,
    `Period,${escapeCsv(dataset.rangeLabel)}`,
    `Total Earnings (INR),${dataset.totalInr}`,
    `Completed Rides,${dataset.completedRides}`,
    `Driving Time,${escapeCsv(dataset.totalDrivingTime)}`,
    `Distance (km),${dataset.totalDistanceKm}`,
    '',
    'Breakdown Category,Amount (INR),Share (%)',
    ...dataset.breakdown.map(
      (b) => `${escapeCsv(b.label)},${b.amountInr},${b.percentage}%`,
    ),
    '',
    'Trip ID,Passenger,Category,Route,Date,Time,Amount (INR),Status',
    ...dataset.recentTrips.map((trip) =>
      [
        escapeCsv(trip.id),
        escapeCsv(trip.passengerName),
        escapeCsv(trip.passengerRoleLabel),
        escapeCsv(trip.routeLabel),
        escapeCsv(trip.dateLabel),
        escapeCsv(trip.timeLabel),
        trip.amountInr,
        escapeCsv(trip.status),
      ].join(','),
    ),
  ];

  return rows.join('\n');
}

export function filterRequestsForDriver(
  requests: readonly PassengerRequest[],
  driverType: DriverType,
  agencyId?: string,
): PassengerRequest[] {
  return requests.filter((req) => {
    if (driverType === 'INDIVIDUAL') {
      return (
        req.eligibleDriverType === 'INDIVIDUAL' ||
        req.eligibleDriverType === 'BOTH'
      );
    }
    if (req.eligibleDriverType === 'INDIVIDUAL') return false;
    if (req.agencyIdRequired && agencyId && req.agencyIdRequired !== agencyId) {
      return false;
    }
    return true;
  });
}

export function filterNotificationsForDriver(
  notifications: readonly DriverNotification[],
  driverType: DriverType,
): DriverNotification[] {
  return notifications.filter(
    (item) => !item.agencyOnly || driverType === 'AGENCY',
  );
}

export function getRangeDataset(
  range: EarningsDateRange,
  extraCompletedCount = 0,
): EarningsRangeDataset {
  const base = MOCK_EARNINGS_DATASETS[range];
  if (extraCompletedCount <= 0) return base;

  // Add mock ₹120 per newly accepted demo request while preserving exact reconciliation (84/24/12 split = 70%/20%/10%)
  const addedInr = extraCompletedCount * 120;
  const addedBase = extraCompletedCount * 84;
  const addedIncentive = extraCompletedCount * 24;
  const addedExtra = extraCompletedCount * 12;
  const newTotal = base.totalInr + addedInr;

  const updatedBreakdown: EarningsBreakdownItem[] = base.breakdown.map((b) => {
    if (b.id === 'base') {
      return { ...b, amountInr: b.amountInr + addedBase };
    }
    if (b.id === 'incentives') {
      return { ...b, amountInr: b.amountInr + addedIncentive };
    }
    return { ...b, amountInr: b.amountInr + addedExtra };
  });

  return {
    ...base,
    totalInr: newTotal,
    completedRides: base.completedRides + extraCompletedCount,
    totalPassengers: base.totalPassengers + extraCompletedCount,
    breakdown: updatedBreakdown,
  };
}

export function validateTrustedContactInput(
  name: string,
  relationship: string,
  phone: string,
): string | null {
  if (name.trim().length < 2) return 'Enter a contact name (at least 2 characters).';
  if (relationship.trim().length < 2) return 'Enter a relationship.';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return 'Enter a valid 10-digit phone number.';
  return null;
}

export function createTrustedContactRecord(
  name: string,
  relationship: string,
  phone: string,
): TrustedContact {
  return {
    id: `contact-${Date.now()}`,
    name: name.trim(),
    relationship: relationship.trim(),
    phone: phone.trim(),
  };
}

