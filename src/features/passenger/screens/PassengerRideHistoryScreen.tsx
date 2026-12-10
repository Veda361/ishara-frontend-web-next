'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Filter, History, Search } from 'lucide-react';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import {
  RideHistoryCard,
  RideHistoryFilters,
} from '../components/RideHistoryComponents';
import { usePassenger } from '../hooks/usePassenger';
import { passengerService } from '../services/passengerService';
import type { RideHistoryFilterTab } from '../types';

export function PassengerRideHistoryScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const { rideHistoryEntries } = usePassenger();

  const [tab, setTab] = useState<RideHistoryFilterTab>('ALL');
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredEntries = useMemo(
    () => passengerService.filterRideHistory(rideHistoryEntries, tab, searchTerm),
    [rideHistoryEntries, tab, searchTerm],
  );

  const groupedPeriods = useMemo(() => {
    const order = ['THIS_WEEK', 'LAST_MONTH', 'OLDER_MONTHS'] as const;
    return order
      .map((period) => {
        const items = filteredEntries.filter((item) => item.period === period);
        return {
          key: period,
          heading: items[0]?.periodHeading ?? '',
          items,
        };
      })
      .filter((g) => g.items.length > 0);
  }, [filteredEntries]);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Ride History" />;
  }

  return (
    <PassengerAppShell activeTab="profile">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.profile)}
                className={commonStyles.backBtn}
                aria-label="Back to Profile"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <h1 className={commonStyles.pageTitle}>Ride History</h1>
            </div>

            <button
              type="button"
              onClick={() => setFilterOpen((p) => !p)}
              className={commonStyles.backBtn}
              aria-label="Filter ride history by stop or bus number"
              aria-expanded={filterOpen}
              style={
                filterOpen
                  ? { backgroundColor: '#4035f5', color: '#ffffff' }
                  : undefined
              }
            >
              <Filter size={17} aria-hidden="true" />
            </button>
          </div>

          {filterOpen ? (
            <div
              className={commonStyles.card}
              style={{
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <Search size={17} color="#4035f5" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter by stop or bus registration (e.g. UP32 AB 1234)..."
                aria-label="Filter ride history text"
                style={{
                  border: 0,
                  background: 'transparent',
                  width: '100%',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  outline: 'none',
                }}
              />
            </div>
          ) : null}

          <RideHistoryFilters activeTab={tab} onSelectTab={setTab} />

          {groupedPeriods.length === 0 ? (
            <section
              className={commonStyles.card}
              style={{ textAlign: 'center', padding: '36px 20px' }}
            >
              <History size={30} color="#777b9b" aria-hidden="true" />
              <h2 style={{ margin: '10px 0 4px', fontSize: '1.1rem', fontWeight: 800 }}>
                No matching rides in {tab.toLowerCase()}
              </h2>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#777b9b' }}>
                Try another status filter or search term.
              </p>
            </section>
          ) : (
            groupedPeriods.map((group) => (
              <section key={group.key} aria-label={group.heading}>
                <h2
                  style={{
                    margin: '0 0 10px',
                    fontSize: '1.05rem',
                    fontWeight: 800,
                    color: '#11152f',
                  }}
                >
                  {group.heading}
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {group.items.map((entry) => (
                    <RideHistoryCard key={entry.id} entry={entry} />
                  ))}
                </div>
              </section>
            ))
          )}
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

