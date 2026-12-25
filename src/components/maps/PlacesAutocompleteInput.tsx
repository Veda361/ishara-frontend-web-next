'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Search,
} from 'lucide-react';
import type {
  Coordinates,
  PlaceAutocompleteSuggestionDto,
} from '@ishaara/shared-types';
import { GoogleMapView } from '@/components/maps/GoogleMapView';
import { webApiClient } from '@/lib/api-client';
import {
  buildReverseGeocodedSnapshot,
  DESKTOP_ACCURACY_DISCLAIMER,
  detectDeviceLocationProfile,
  getHonestLocationStatusPresentation,
  requestFreshBrowserPosition,
} from '@/lib/location/browserGeolocation';

export interface SelectedPlaceValue {
  placeId: string | null;
  label: string;
  area: string;
  /** Authoritative coordinate snapshot (never overwritten by reverse-geocode centroid). */
  coordinates: Coordinates;
  meta?: {
    sourceMode: 'DEVICE' | 'MANUAL_MAP' | 'SEARCH';
    accuracyMeters?: number | null;
    recordedAtIso?: string;
    isApproximate?: boolean;
  };
}

export interface PlacesAutocompleteInputProps {
  id?: string;
  label: string;
  value: string;
  placeholder?: string;
  locationBias?: Coordinates;
  allowCurrentLocation?: boolean;
  onSelectPlace: (place: SelectedPlaceValue) => void;
  onInputChange?: (text: string) => void;
  presetLocations?: readonly SelectedPlaceValue[];
  disabled?: boolean;
}

interface PendingLocationReview {
  place: SelectedPlaceValue;
  sourceMode: 'DEVICE' | 'MANUAL_MAP';
  statusLabel: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
  sourceLabel: string;
  accuracyMeters: number | null;
  recordedAtIso: string;
  isApproximate: boolean;
  isNetworkEstimated: boolean;
  isDesktopBrowser: boolean;
  desktopDisclosure: string;
  reverseGeocodeError: string | null;
}

export function PlacesAutocompleteInput({
  id,
  label,
  value,
  placeholder = 'Search address or landmark...',
  locationBias,
  allowCurrentLocation = false,
  onSelectPlace,
  onInputChange,
  presetLocations = [],
  disabled = false,
}: PlacesAutocompleteInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listboxId = `${inputId}-listbox`;

  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceAutocompleteSuggestionDto[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingReview, setPendingReview] = useState<PendingLocationReview | null>(null);
  const [showManualMapPicker, setShowManualMapPicker] = useState(false);
  const [manualResolving, setManualResolving] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const sessionTokenRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}`,
  );

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setErrorMsg(null);
      void webApiClient.maps
        .autocompletePlaces(
          {
            query: trimmed,
            sessionToken: sessionTokenRef.current,
            ...(locationBias ? { locationBias } : {}),
            regionCode: 'IN',
          },
          controller.signal,
        )
        .then((items) => {
          if (!controller.signal.aborted) {
            setSuggestions(items);
            setActiveIndex(-1);
          }
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const message =
            err instanceof Error
              ? err.message
              : 'Unable to fetch place suggestions right now.';
          setErrorMsg(message);
          setSuggestions([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [locationBias, open, query]);

  const handleChooseSuggestion = async (item: PlaceAutocompleteSuggestionDto) => {
    setLoading(true);
    setErrorMsg(null);
    setPendingReview(null);
    setShowManualMapPicker(false);
    try {
      const details = await webApiClient.maps.getPlaceDetails({
        placeId: item.placeId,
        sessionToken: sessionTokenRef.current,
      });
      sessionTokenRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
      setQuery(details.displayName);
      setOpen(false);
      setSuggestions([]);
      onSelectPlace({
        placeId: details.placeId,
        label: details.displayName,
        area: details.formattedAddress,
        coordinates: {
          latitude: details.latitude,
          longitude: details.longitude,
        },
        meta: {
          sourceMode: 'SEARCH',
        },
      });
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not retrieve coordinates for this place.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    setErrorMsg(null);
    setPendingReview(null);
    setShowManualMapPicker(false);

    try {
      const fresh = await requestFreshBrowserPosition({ maximumAgeMs: 0 });
      if (!fresh.ok) {
        setErrorMsg(fresh.message);
        return;
      }

      const pos = fresh.position;
      const presentation = getHonestLocationStatusPresentation(
        pos.status,
        pos,
        'DEVICE',
      );
      const isDesktop = pos.deviceProfile.environment === 'DESKTOP_OR_LAPTOP';

      let formattedAddress = `Coordinates (${pos.coordinates.latitude.toFixed(5)}, ${pos.coordinates.longitude.toFixed(5)})`;
      let resolvedLabel = 'Device location';
      let placeId: string | null = null;
      let reverseError: string | null = null;

      try {
        // Always preserve original validated coordinates; reverse-geocoding only supplies human address.
        const geocoded = await webApiClient.maps.reverseGeocode(pos.coordinates);
        const snapshot = buildReverseGeocodedSnapshot({
          sourceCoordinates: pos.coordinates,
          geocodeResult: geocoded,
          accuracyMeters: pos.accuracyMeters,
          recordedAtIso: pos.recordedAtIso,
          sourceMode: 'DEVICE',
          isApproximate: pos.isLowAccuracy || isDesktop,
        });
        formattedAddress = snapshot.formattedAddress;
        resolvedLabel =
          snapshot.formattedAddress.split(',')[0]?.trim() || 'Current location';
        placeId = snapshot.placeId;
      } catch (err: unknown) {
        reverseError =
          err instanceof Error
            ? `Address lookup failed (${err.message}). Exact device coordinates remain intact above.`
            : 'Unable to resolve street address for your coordinates.';
      }

      const candidatePlace: SelectedPlaceValue = {
        placeId,
        label: resolvedLabel,
        area: formattedAddress,
        coordinates: pos.coordinates,
        meta: {
          sourceMode: 'DEVICE',
          accuracyMeters: pos.accuracyMeters,
          recordedAtIso: pos.recordedAtIso,
          isApproximate: pos.isLowAccuracy || isDesktop,
        },
      };

      // Always require explicit user confirmation before applying device coordinates to pickup!
      setPendingReview({
        place: candidatePlace,
        sourceMode: 'DEVICE',
        statusLabel: presentation.label,
        tone: presentation.tone,
        sourceLabel: presentation.sourceLabel,
        accuracyMeters: pos.accuracyMeters,
        recordedAtIso: pos.recordedAtIso,
        isApproximate: pos.isLowAccuracy,
        isNetworkEstimated: pos.isNetworkEstimated,
        isDesktopBrowser: isDesktop,
        desktopDisclosure: pos.deviceProfile.advisoryDisclosure,
        reverseGeocodeError: reverseError,
      });
      setOpen(false);
    } finally {
      setLocating(false);
    }
  };

  const handleManualMapSelect = async (coords: Coordinates) => {
    setManualResolving(true);
    setErrorMsg(null);
    const nowIso = new Date().toISOString();
    const deviceProfile = detectDeviceLocationProfile();
    const presentation = getHonestLocationStatusPresentation(
      'ACTIVE_ACCURATE',
      null,
      'MANUAL_MAP',
    );

    let formattedAddress = `Manual pin (${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)})`;
    let resolvedLabel = 'Manual Map Pin';
    let placeId: string | null = null;
    let reverseError: string | null = null;

    try {
      const geocoded = await webApiClient.maps.reverseGeocode(coords);
      const snapshot = buildReverseGeocodedSnapshot({
        sourceCoordinates: coords,
        geocodeResult: geocoded,
        accuracyMeters: null,
        recordedAtIso: nowIso,
        sourceMode: 'MANUAL_MAP',
        isApproximate: false,
      });
      formattedAddress = snapshot.formattedAddress;
      resolvedLabel =
        snapshot.formattedAddress.split(',')[0]?.trim() || 'Manual Map Pin';
      placeId = snapshot.placeId;
    } catch (err: unknown) {
      reverseError =
        err instanceof Error
          ? `Address lookup unavailable (${err.message}). Your clicked map coordinates remain intact.`
          : 'Address lookup unavailable; your clicked map coordinates remain intact.';
    } finally {
      setManualResolving(false);
    }

    setPendingReview({
      place: {
        placeId,
        label: resolvedLabel,
        area: formattedAddress,
        coordinates: coords,
        meta: {
          sourceMode: 'MANUAL_MAP',
          accuracyMeters: null,
          recordedAtIso: nowIso,
          isApproximate: false,
        },
      },
      sourceMode: 'MANUAL_MAP',
      statusLabel: presentation.label,
      tone: presentation.tone,
      sourceLabel: presentation.sourceLabel,
      accuracyMeters: null,
      recordedAtIso: nowIso,
      isApproximate: false,
      isNetworkEstimated: false,
      isDesktopBrowser: deviceProfile.environment === 'DESKTOP_OR_LAPTOP',
      desktopDisclosure: '',
      reverseGeocodeError: reverseError,
    });
  };

  const filteredPresets =
    query.trim().length < 2
      ? presetLocations
      : presetLocations.filter(
          (p) =>
            p.label.toLowerCase().includes(query.trim().toLowerCase()) ||
            p.area.toLowerCase().includes(query.trim().toLowerCase()),
        );

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <label
        htmlFor={inputId}
        style={{
          display: 'block',
          fontSize: '0.78rem',
          fontWeight: 700,
          color: '#515678',
          marginBottom: '6px',
        }}
      >
        {label}
      </label>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div
          style={{
            position: 'relative',
            flex: 1,
            minWidth: '200px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Search
            size={16}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '12px',
              color: '#767a99',
              pointerEvents: 'none',
            }}
          />
          <input
            id={inputId}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            value={query}
            disabled={disabled}
            placeholder={placeholder}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              window.setTimeout(() => setOpen(false), 180);
            }}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              setOpen(true);
              setErrorMsg(null);
              onInputChange?.(next);
            }}
            onKeyDown={(e) => {
              if (!open) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  suggestions.length > 0 ? Math.min(prev + 1, suggestions.length - 1) : -1,
                );
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) => Math.max(prev - 1, 0));
              } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
                e.preventDefault();
                void handleChooseSuggestion(suggestions[activeIndex]);
              } else if (e.key === 'Escape') {
                setOpen(false);
              }
            }}
            style={{
              width: '100%',
              padding: '11px 36px 11px 36px',
              borderRadius: '12px',
              border: '1px solid #d5dcf2',
              backgroundColor: '#ffffff',
              color: '#11152f',
              fontSize: '0.92rem',
            }}
          />
          {loading ? (
            <Loader2
              size={16}
              aria-label="Searching places"
              style={{
                position: 'absolute',
                right: '12px',
                color: '#4035f5',
                animation: 'spin 1s linear infinite',
              }}
            />
          ) : null}
        </div>

        {allowCurrentLocation ? (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={disabled || locating}
              onClick={() => void handleUseCurrentLocation()}
              style={{
                height: '42px',
                padding: '0 12px',
                borderRadius: '12px',
                border: '1px solid #d5dcf2',
                backgroundColor: '#f5f6ff',
                color: '#4035f5',
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
              title="Request current device/browser location"
            >
              {locating ? (
                <Loader2 size={15} aria-hidden="true" />
              ) : (
                <LocateFixed size={15} aria-hidden="true" />
              )}
              <span>{locating ? 'Locating device...' : 'Use Current Location'}</span>
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => setShowManualMapPicker((prev) => !prev)}
              style={{
                height: '42px',
                padding: '0 10px',
                borderRadius: '12px',
                border: '1px solid #d5dcf2',
                backgroundColor: showManualMapPicker ? '#11152f' : '#ffffff',
                color: showManualMapPicker ? '#ffffff' : '#334155',
                fontSize: '0.78rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
              title="Manually click pickup pin on map"
            >
              <MapIcon size={14} aria-hidden="true" />
              <span>{showManualMapPicker ? 'Hide Map Picker' : 'Pick on Map'}</span>
            </button>
          </div>
        ) : null}
      </div>

      {errorMsg ? (
        <div
          role="alert"
          style={{
            marginTop: '8px',
            padding: '10px 12px',
            borderRadius: '12px',
            border: '1px solid #fecaca',
            backgroundColor: '#fef2f2',
            color: '#991b1b',
            fontSize: '0.78rem',
            fontWeight: 600,
            lineHeight: 1.45,
          }}
        >
          <p style={{ margin: '0 0 6px' }}>
            <strong>Location unavailable:</strong> {errorMsg}
          </p>
          {allowCurrentLocation && !showManualMapPicker ? (
            <button
              type="button"
              onClick={() => setShowManualMapPicker(true)}
              style={{
                border: '1px solid #fca5a5',
                backgroundColor: '#ffffff',
                color: '#991b1b',
                borderRadius: '8px',
                padding: '4px 10px',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Open Manual Map Selection
            </button>
          ) : null}
        </div>
      ) : null}

      {pendingReview ? (
        <div
          role="alertdialog"
          aria-label="Confirm detected pickup location"
          style={{
            marginTop: '8px',
            padding: '12px',
            borderRadius: '12px',
            border:
              pendingReview.tone === 'success' && !pendingReview.isDesktopBrowser
                ? '1px solid #86efac'
                : '1px solid #fcd34d',
            backgroundColor:
              pendingReview.tone === 'success' && !pendingReview.isDesktopBrowser
                ? '#f0fdf4'
                : '#fffbeb',
            color: '#1e293b',
            fontSize: '0.79rem',
            lineHeight: 1.5,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              marginBottom: '6px',
            }}
          >
            <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>
              {pendingReview.statusLabel}
            </strong>
            <span
              style={{
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '0.71rem',
                fontWeight: 700,
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#334155',
              }}
            >
              {pendingReview.sourceMode === 'MANUAL_MAP'
                ? 'Manual confirmation required'
                : pendingReview.isApproximate || pendingReview.isDesktopBrowser
                  ? 'Approximate — confirm before saving'
                  : 'Confirm before saving'}
            </span>
          </div>

          <p style={{ margin: '0 0 4px' }}>
            <strong>Coordinates:</strong>{' '}
            {pendingReview.place.coordinates.latitude.toFixed(6)},{' '}
            {pendingReview.place.coordinates.longitude.toFixed(6)}
            {pendingReview.accuracyMeters !== null
              ? ` (±${Math.round(pendingReview.accuracyMeters)} m)`
              : ''}
          </p>
          <p style={{ margin: '0 0 4px' }}>
            <strong>Resolved Address:</strong> {pendingReview.place.area}
          </p>
          <p style={{ margin: '0 0 6px', fontSize: '0.74rem', color: '#475569' }}>
            <strong>Source:</strong> {pendingReview.sourceLabel} ·{' '}
            <strong>Captured:</strong>{' '}
            {new Date(pendingReview.recordedAtIso).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </p>

          {pendingReview.reverseGeocodeError ? (
            <p style={{ margin: '0 0 6px', color: '#b91c1c', fontWeight: 600 }}>
              {pendingReview.reverseGeocodeError}
            </p>
          ) : null}

          {pendingReview.sourceMode === 'DEVICE' &&
          (pendingReview.isApproximate ||
            pendingReview.isNetworkEstimated ||
            pendingReview.isDesktopBrowser) ? (
            <p
              style={{
                margin: '0 0 8px',
                color: '#78350f',
                display: 'flex',
                gap: '6px',
                alignItems: 'flex-start',
              }}
            >
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              <span>
                {pendingReview.isDesktopBrowser
                  ? DESKTOP_ACCURACY_DISCLAIMER
                  : pendingReview.desktopDisclosure}
              </span>
            </p>
          ) : null}

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setQuery(pendingReview.place.label);
                onSelectPlace(pendingReview.place);
                setPendingReview(null);
                setShowManualMapPicker(false);
              }}
              style={{
                border: '1px solid #16a34a',
                backgroundColor: '#16a34a',
                color: '#ffffff',
                borderRadius: '8px',
                padding: '5px 12px',
                fontSize: '0.76rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
              }}
            >
              <Check size={14} aria-hidden="true" />
              <span>Confirm Pickup Location</span>
            </button>

            <button
              type="button"
              onClick={() => setShowManualMapPicker(true)}
              style={{
                border: '1px solid #94a3b8',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                borderRadius: '8px',
                padding: '5px 10px',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Pick Manually on Map
            </button>

            <button
              type="button"
              onClick={() => {
                setPendingReview(null);
                setShowManualMapPicker(false);
              }}
              style={{
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                borderRadius: '8px',
                padding: '5px 10px',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Discard &amp; Search Manually
            </button>
          </div>
        </div>
      ) : null}

      {showManualMapPicker ? (
        <div
          style={{
            marginTop: '10px',
            padding: '10px',
            borderRadius: '14px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#f8fafc',
          }}
        >
          <p
            style={{
              margin: '0 0 8px',
              fontSize: '0.76rem',
              fontWeight: 700,
              color: '#334155',
            }}
          >
            {manualResolving
              ? 'Resolving address for selected map pin...'
              : 'Manual pickup selection: click anywhere on the map to choose your exact pickup pin.'}
          </p>
          <GoogleMapView
            center={
              pendingReview?.place.coordinates ??
              locationBias
            }
            markers={
              pendingReview
                ? [
                    {
                      id: 'manual-pickup-pin',
                      latitude: pendingReview.place.coordinates.latitude,
                      longitude: pendingReview.place.coordinates.longitude,
                      title: pendingReview.place.label,
                      label: 'P',
                      kind: 'pickup',
                    },
                  ]
                : []
            }
            interactiveSelection
            fitBounds={false}
            zoom={14}
            height={200}
            ariaLabel="Manual pickup location pin selector"
            onSelectCoordinates={(coords) => void handleManualMapSelect(coords)}
          />
        </div>
      ) : null}

      {open && (suggestions.length > 0 || filteredPresets.length > 0) ? (
        <div
          id={listboxId}
          role="listbox"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 'calc(100% + 4px)',
            zIndex: 40,
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #dce1f5',
            boxShadow: '0 14px 28px rgba(17, 21, 47, 0.14)',
            maxHeight: '240px',
            overflowY: 'auto',
          }}
        >
          {suggestions.map((item, idx) => (
            <button
              key={item.placeId}
              type="button"
              role="option"
              aria-selected={idx === activeIndex}
              onMouseDown={(e) => {
                e.preventDefault();
                void handleChooseSuggestion(item);
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                border: 'none',
                borderBottom: '1px solid #f0f2fb',
                padding: '10px 14px',
                backgroundColor: idx === activeIndex ? '#f5f6ff' : '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
              }}
            >
              <MapPin
                size={15}
                style={{ color: '#4035f5', marginTop: '3px', flexShrink: 0 }}
                aria-hidden="true"
              />
              <span>
                <strong
                  style={{
                    display: 'block',
                    fontSize: '0.88rem',
                    color: '#11152f',
                  }}
                >
                  {item.primaryText}
                </strong>
                <span style={{ fontSize: '0.76rem', color: '#6b7094' }}>
                  {item.secondaryText || item.fullText}
                </span>
              </span>
            </button>
          ))}

          {suggestions.length === 0 &&
            filteredPresets.map((preset) => (
              <button
                key={`${preset.label}-${preset.coordinates.latitude}`}
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(e) => {
                  e.preventDefault();
                  setQuery(preset.label);
                  setOpen(false);
                  setPendingReview(null);
                  setShowManualMapPicker(false);
                  onSelectPlace({ ...preset, meta: { sourceMode: 'SEARCH' } });
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  border: 'none',
                  borderBottom: '1px solid #f0f2fb',
                  padding: '10px 14px',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                }}
              >
                <MapPin
                  size={15}
                  style={{ color: '#6b7094', marginTop: '3px', flexShrink: 0 }}
                  aria-hidden="true"
                />
                <span>
                  <strong
                    style={{
                      display: 'block',
                      fontSize: '0.88rem',
                      color: '#11152f',
                    }}
                  >
                    {preset.label}
                  </strong>
                  <span style={{ fontSize: '0.76rem', color: '#6b7094' }}>
                    {preset.area}
                  </span>
                </span>
              </button>
            ))}
        </div>
      ) : null}
    </div>
  );
}
