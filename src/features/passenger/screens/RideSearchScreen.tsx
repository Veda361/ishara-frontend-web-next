'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Calendar,
  ChevronRight,
  Clock,
  MapPin,
  Mic,
} from 'lucide-react';
import type { RoutePreviewResultDto } from '@ishaara/shared-types';
import { GoogleMapView, type MapMarkerInput } from '@/components/maps/GoogleMapView';
import {
  PlacesAutocompleteInput,
  type SelectedPlaceValue,
} from '@/components/maps/PlacesAutocompleteInput';
import { PageContainer } from '@/components/common/PageContainer';
import { AuthRouteGate } from '@/components/auth/AuthRouteGate';
import { APP_ROUTES } from '@/config/routes';
import { useAuthGuard } from '@/features/auth/hooks/useAuthGuard';
import { webApiClient } from '@/lib/api-client';
import { CAMPUS_STOPS, SUGGESTED_STOP_IDS } from '../data/campusCatalog';
import { PassengerAppShell } from '../components/PassengerAppShell';
import commonStyles from '../components/PassengerCommon.module.css';
import { usePassenger } from '../hooks/usePassenger';
import { validateSearchQuery } from '../services/passengerService';
import type { CampusStop } from '../types';

const DATE_OPTIONS = ['Today', 'Tomorrow'] as const;
const TIME_OPTIONS = [
  'Leaving now',
  '09:30 AM',
  '10:00 AM',
  '04:30 PM',
  '05:30 PM',
] as const;

export function RideSearchScreen() {
  const router = useRouter();
  const guard = useAuthGuard({
    minStep: 'PROFILE_COMPLETED',
    requiredRole: 'PASSENGER',
  });
  const {
    searchQuery,
    recentSearches,
    updateSearchQuery,
    swapSearchStops,
    recordRecentStop,
    clearRecentSearches,
  } = usePassenger();

  const [activeField, setActiveField] = useState<'PICKUP' | 'DESTINATION'>(
    'DESTINATION',
  );
  const [placeInputText, setPlaceInputText] = useState('');
  const [routePreview, setRoutePreview] = useState<RoutePreviewResultDto | null>(null);
  const [routePreviewError, setRoutePreviewError] = useState<string | null>(null);
  const [routePreviewLoading, setRoutePreviewLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [manualMapMode, setManualMapMode] = useState(false);
  const [pickupStatusNote, setPickupStatusNote] = useState<string>(
    'Pickup coordinates ready',
  );

  useEffect(() => {
    if (!guard.authorized) return;
    const pLat = searchQuery.pickupCoordinates.latitude;
    const pLng = searchQuery.pickupCoordinates.longitude;
    const dLat = searchQuery.destinationCoordinates.latitude;
    const dLng = searchQuery.destinationCoordinates.longitude;
    if (Math.abs(pLat - dLat) < 0.0005 && Math.abs(pLng - dLng) < 0.0005) {
      setRoutePreview(null);
      setRoutePreviewError(null);
      return;
    }

    const controller = new AbortController();
    setRoutePreviewLoading(true);
    setRoutePreviewError(null);

    void webApiClient.maps
      .previewRoute(
        {
          origin: searchQuery.pickupCoordinates,
          destination: searchQuery.destinationCoordinates,
        },
        controller.signal,
      )
      .then((res) => {
        if (!controller.signal.aborted) {
          setRoutePreview(res);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setRoutePreview(null);
        setRoutePreviewError(
          err instanceof Error ? err.message : 'Unable to calculate route preview right now.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setRoutePreviewLoading(false);
        }
      });

    return () => controller.abort();
  }, [
    guard.authorized,
    searchQuery.destinationCoordinates,
    searchQuery.pickupCoordinates,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  if (!guard.authorized) {
    return <AuthRouteGate guard={guard} targetName="Ride Search" />;
  }

  const suggestedStops = SUGGESTED_STOP_IDS.map((id) =>
    CAMPUS_STOPS.find((s) => s.id === id),
  ).filter((s): s is CampusStop => Boolean(s));

  const presetPlaces: SelectedPlaceValue[] = CAMPUS_STOPS.map((stop) => ({
    placeId: stop.id,
    label: stop.name,
    area: stop.area,
    coordinates: { latitude: stop.latitude, longitude: stop.longitude },
  }));

  const mapMarkers: MapMarkerInput[] = [
    {
      id: 'search-pickup',
      latitude: searchQuery.pickupCoordinates.latitude,
      longitude: searchQuery.pickupCoordinates.longitude,
      title: searchQuery.pickupName,
      label: 'P',
      kind: 'pickup',
    },
    {
      id: 'search-destination',
      latitude: searchQuery.destinationCoordinates.latitude,
      longitude: searchQuery.destinationCoordinates.longitude,
      title: searchQuery.destinationName,
      label: 'D',
      kind: 'destination',
    },
  ];

  const applyPlaceSelection = (place: SelectedPlaceValue) => {
    setValidationError(null);
    if (activeField === 'PICKUP') {
      const mode = place.meta?.sourceMode ?? 'SEARCH';
      const accSuffix =
        typeof place.meta?.accuracyMeters === 'number'
          ? ` (±${Math.round(place.meta.accuracyMeters)} m)`
          : '';
      setPickupStatusNote(
        mode === 'MANUAL_MAP'
          ? `Manual pickup selection (${place.coordinates.latitude.toFixed(5)}, ${place.coordinates.longitude.toFixed(5)})`
          : mode === 'DEVICE'
            ? `${place.meta?.isApproximate ? 'Approximate location' : 'Fresh device location'} confirmed${accSuffix}`
            : `Selected pickup (${place.coordinates.latitude.toFixed(5)}, ${place.coordinates.longitude.toFixed(5)})`,
      );
      updateSearchQuery({
        pickupId: place.placeId ?? `place-${Date.now()}`,
        pickupName: place.label,
        pickupArea: place.area,
        pickupCoordinates: place.coordinates,
      });
      setManualMapMode(false);
      setActiveField('DESTINATION');
    } else {
      updateSearchQuery({
        destinationId: place.placeId ?? `place-${Date.now()}`,
        destinationName: place.label,
        destinationArea: place.area,
        destinationCoordinates: place.coordinates,
      });
    }
    setPlaceInputText('');
  };

  const handleManualMapPickup = async (coords: { latitude: number; longitude: number }) => {
    setValidationError(null);
    let label = 'Manual Map Pin';
    let area = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
    let placeId: string | null = `manual-${Date.now()}`;

    try {
      const geocoded = await webApiClient.maps.reverseGeocode(coords);
      area = geocoded.formattedAddress;
      label = geocoded.formattedAddress.split(',')[0]?.trim() || 'Manual Map Pin';
      placeId = geocoded.placeId ?? placeId;
    } catch {
      // Preserve clicked map coordinates even if reverse-geocoding fails.
    }

    setPickupStatusNote(
      `Manual pickup selection (${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)})`,
    );
    updateSearchQuery({
      pickupId: placeId,
      pickupName: label,
      pickupArea: area,
      // Always keep the user's clicked pin coordinates instead of geocoder centroid.
      pickupCoordinates: coords,
    });
    setManualMapMode(false);
  };

  const applyStopSelection = (stop: CampusStop) => {
    setValidationError(null);
    recordRecentStop(stop.id);
    applyPlaceSelection({
      placeId: stop.id,
      label: stop.name,
      area: stop.area,
      coordinates: {
        latitude: stop.latitude,
        longitude: stop.longitude,
      },
    });
  };

  const handleVoiceSearch = () => {
    if (!speechSupported || typeof window === 'undefined') return;
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Rec) return;

    const rec = new Rec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    setVoiceListening(true);
    setVoiceNotice('Listening for campus stop name...');
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript ?? '';
      if (spoken) {
        setPlaceInputText(spoken);
        setVoiceNotice(`Recognized: "${spoken}"`);
      }
      setVoiceListening(false);
    };
    rec.onerror = () => {
      setVoiceListening(false);
      setVoiceNotice('Voice capture unavailable or permission denied.');
    };
    rec.onend = () => {
      setVoiceListening(false);
    };
    rec.start();
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const validationErr = validateSearchQuery(searchQuery);
    if (validationErr) {
      setValidationError(validationErr);
      return;
    }
    setValidationError(null);
    router.push(APP_ROUTES.passenger.results);
  };

  return (
    <PassengerAppShell activeTab="explore">
      <main className={commonStyles.main}>
        <PageContainer className={commonStyles.container}>
          {/* Header */}
          <div className={commonStyles.headerRow}>
            <div className={commonStyles.headerLeft}>
              <button
                type="button"
                onClick={() => router.push(APP_ROUTES.passenger.dashboard)}
                className={commonStyles.backBtn}
                aria-label="Back to Student Home"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <div>
                <h1 className={commonStyles.pageTitle}>Search</h1>
                <p className={commonStyles.pageSubtitle}>
                  Select pickup stop, destination, date, and departure time
                </p>
              </div>
            </div>

            {speechSupported ? (
              <button
                type="button"
                onClick={handleVoiceSearch}
                className={commonStyles.backBtn}
                aria-label="Voice search campus stop"
                style={
                  voiceListening
                    ? { backgroundColor: '#4035f5', color: '#ffffff' }
                    : undefined
                }
              >
                <Mic size={18} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {voiceNotice ? (
            <div className={commonStyles.feedbackBannerInfo} role="status">
              {voiceNotice}
            </div>
          ) : null}

          {validationError ? (
            <div className={commonStyles.feedbackBannerError} role="alert">
              {validationError}
            </div>
          ) : null}

          <form
            onSubmit={handleSearchSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            {/* Pickup + Destination + Swap + Date/Time Card */}
            <section className={commonStyles.card}>
              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setActiveField('PICKUP')}
                  style={{
                    textAlign: 'left',
                    padding: '12px 48px 12px 14px',
                    borderRadius: '14px',
                    border:
                      activeField === 'PICKUP'
                        ? '2px solid #4035f5'
                        : '1px solid #e2e5f3',
                    backgroundColor:
                      activeField === 'PICKUP' ? '#f7f8ff' : '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#777b9b' }}>
                    PICKUP STOP {activeField === 'PICKUP' ? '(Selecting below)' : ''} ·{' '}
                    {pickupStatusNote}
                  </span>
                  <p style={{ margin: '2px 0 0', fontWeight: 800, color: '#11152f' }}>
                    {searchQuery.pickupName}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    {searchQuery.pickupArea}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveField('DESTINATION')}
                  style={{
                    textAlign: 'left',
                    padding: '12px 48px 12px 14px',
                    borderRadius: '14px',
                    border:
                      activeField === 'DESTINATION'
                        ? '2px solid #4035f5'
                        : '1px solid #e2e5f3',
                    backgroundColor:
                      activeField === 'DESTINATION' ? '#f7f8ff' : '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#777b9b' }}>
                    DESTINATION {activeField === 'DESTINATION' ? '(Selecting below)' : ''}
                  </span>
                  <p style={{ margin: '2px 0 0', fontWeight: 800, color: '#11152f' }}>
                    {searchQuery.destinationName}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#777b9b' }}>
                    {searchQuery.destinationArea}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setValidationError(null);
                    swapSearchStops();
                  }}
                  aria-label="Swap pickup and destination locations"
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '38px',
                    height: '38px',
                    borderRadius: '999px',
                    border: '1px solid #d5dafc',
                    backgroundColor: '#ffffff',
                    color: '#4035f5',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(17,21,47,0.1)',
                    cursor: 'pointer',
                  }}
                >
                  <ArrowUpDown size={16} aria-hidden="true" />
                </button>
              </div>

              {/* Date & Time Bar */}
              <div
                style={{
                  marginTop: '12px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '10px',
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 12px',
                    borderRadius: '12px',
                    border: '1px solid #e2e5f3',
                    backgroundColor: '#f7f8ff',
                  }}
                >
                  <Calendar size={16} color="#4035f5" aria-hidden="true" />
                  <select
                    aria-label="Travel date"
                    value={searchQuery.dateLabel}
                    onChange={(e) =>
                      updateSearchQuery({ dateLabel: e.target.value })
                    }
                    style={{
                      border: 0,
                      background: 'transparent',
                      width: '100%',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      color: '#11152f',
                    }}
                  >
                    {DATE_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 12px',
                    borderRadius: '12px',
                    border: '1px solid #e2e5f3',
                    backgroundColor: '#f7f8ff',
                  }}
                >
                  <Clock size={16} color="#4035f5" aria-hidden="true" />
                  <select
                    aria-label="Departure time"
                    value={searchQuery.timeSlotLabel}
                    onChange={(e) =>
                      updateSearchQuery({ timeSlotLabel: e.target.value })
                    }
                    style={{
                      border: 0,
                      background: 'transparent',
                      width: '100%',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      color: '#11152f',
                    }}
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            {/* Google Places API (New) Autocomplete */}
            <section className={commonStyles.card}>
              <PlacesAutocompleteInput
                label={
                  activeField === 'PICKUP'
                    ? 'Search Pickup Location (Places API)'
                    : 'Search Destination (Places API)'
                }
                value={placeInputText}
                placeholder={`Type place or landmark for ${activeField === 'PICKUP' ? 'pickup' : 'destination'}...`}
                locationBias={searchQuery.pickupCoordinates}
                allowCurrentLocation={activeField === 'PICKUP'}
                presetLocations={presetPlaces}
                onInputChange={setPlaceInputText}
                onSelectPlace={applyPlaceSelection}
              />
            </section>

            {/* Interactive Map + Routes API Distance & ETA Preview */}
            <section className={commonStyles.card} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800 }}>
                  Route Preview
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setManualMapMode((prev) => !prev)}
                    style={{
                      border: '1px solid #d5dcf2',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      backgroundColor: manualMapMode ? '#11152f' : '#ffffff',
                      color: manualMapMode ? '#ffffff' : '#4035f5',
                      cursor: 'pointer',
                    }}
                  >
                    {manualMapMode ? 'Cancel Map Pin Mode' : 'Manual Pickup Selection on Map'}
                  </button>
                  {routePreview ? (
                    <span className={commonStyles.pillViolet}>
                      {(routePreview.distanceMeters / 1000).toFixed(1)} km · ~
                      {Math.max(1, Math.round(routePreview.durationSeconds / 60))} min
                      {routePreview.isMock ? ' (mock-dev)' : ''}
                    </span>
                  ) : routePreviewLoading ? (
                    <span style={{ fontSize: '0.78rem', color: '#777b9b', fontWeight: 600 }}>
                      Calculating route...
                    </span>
                  ) : null}
                </div>
              </div>

              {manualMapMode ? (
                <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700, color: '#4035f5' }}>
                  Click anywhere on the map below to set your pickup pin directly.
                </p>
              ) : null}

              {routePreviewError ? (
                <div className={commonStyles.feedbackBannerError} role="alert">
                  {routePreviewError}
                </div>
              ) : null}

              <GoogleMapView
                markers={mapMarkers}
                routePath={routePreview?.geometry.coordinates}
                interactiveSelection={manualMapMode}
                onSelectCoordinates={(coords) => void handleManualMapPickup(coords)}
                height={220}
                ariaLabel="Pickup and destination Google Map preview"
              />
            </section>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '16px',
              }}
            >
              {/* Recent Searches */}
              <section className={commonStyles.card}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>
                    Recent Searches
                  </h2>
                  {recentSearches.length > 0 ? (
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      style={{
                        border: 0,
                        background: 'transparent',
                        color: '#4035f5',
                        fontSize: '0.8125rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Clear All
                    </button>
                  ) : null}
                </div>

                {recentSearches.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.84375rem', color: '#777b9b' }}>
                    No recent stop searches. Select from Suggested stops to fill.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {recentSearches.map((stop) => (
                      <button
                        key={stop.id}
                        type="button"
                        onClick={() => applyStopSelection(stop)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '11px 4px',
                          border: 0,
                          borderBottom: '1px solid #f0f2fb',
                          backgroundColor: 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600, color: '#11152f' }}>
                          <Clock size={16} color="#777b9b" aria-hidden="true" />
                          <span>{stop.name}</span>
                        </span>
                        <ChevronRight size={16} color="#777b9b" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Suggested Stops */}
              <section className={commonStyles.card}>
                <h2 style={{ margin: '0 0 10px', fontSize: '1rem', fontWeight: 800 }}>
                  Suggested
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {suggestedStops.map((stop) => (
                    <button
                      key={stop.id}
                      type="button"
                      onClick={() => applyStopSelection(stop)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '11px 4px',
                        border: 0,
                        borderBottom: '1px solid #f0f2fb',
                        backgroundColor: 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600, color: '#11152f' }}>
                        <MapPin size={16} color="#11152f" aria-hidden="true" />
                        <span>{stop.name}</span>
                      </span>
                      <ChevronRight size={16} color="#777b9b" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </section>
            </div>

            <button type="submit" className={commonStyles.primaryCta}>
              <span>Search Rides</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>
        </PageContainer>
      </main>
    </PassengerAppShell>
  );
}

