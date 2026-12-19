'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Search } from 'lucide-react';
import type {
  Coordinates,
  PlaceAutocompleteSuggestionDto,
} from '@ishaara/shared-types';
import { webApiClient } from '@/lib/api-client';
import {
  DESKTOP_ACCURACY_DISCLAIMER,
  requestFreshBrowserPosition,
} from '@/lib/location/browserGeolocation';

export interface SelectedPlaceValue {
  placeId: string | null;
  label: string;
  area: string;
  coordinates: Coordinates;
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
  const [pendingApproximatePlace, setPendingApproximatePlace] = useState<{
    place: SelectedPlaceValue;
    accuracyMeters: number;
    isNetworkEstimated: boolean;
  } | null>(null);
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
    try {
      const details = await webApiClient.maps.getPlaceDetails({
        placeId: item.placeId,
        sessionToken: sessionTokenRef.current,
      });
      // Rotate Places session token after a selection resolves Place Details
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
    setPendingApproximatePlace(null);

    try {
      const fresh = await requestFreshBrowserPosition({ maximumAgeMs: 0 });
      if (!fresh.ok) {
        setErrorMsg(fresh.message);
        return;
      }

      const geocoded = await webApiClient.maps.reverseGeocode(
        fresh.position.coordinates,
      );
      const resolvedLabel =
        geocoded.formattedAddress.split(',')[0]?.trim() || 'Current location';
      const selectedPlace: SelectedPlaceValue = {
        placeId: geocoded.placeId,
        label: resolvedLabel,
        area: geocoded.formattedAddress,
        coordinates: {
          latitude: geocoded.latitude,
          longitude: geocoded.longitude,
        },
      };

      if (fresh.position.isLowAccuracy) {
        // Never silently fill a coarse IP/Wi-Fi city-level location; require explicit confirmation.
        setPendingApproximatePlace({
          place: selectedPlace,
          accuracyMeters: fresh.position.accuracyMeters,
          isNetworkEstimated: fresh.position.isNetworkEstimated,
        });
        setOpen(false);
        return;
      }

      setQuery(resolvedLabel);
      setOpen(false);
      onSelectPlace(selectedPlace);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to resolve address for your current location.',
      );
    } finally {
      setLocating(false);
    }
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

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <div
          style={{
            position: 'relative',
            flex: 1,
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
            title="Use current GPS location"
          >
            <LocateFixed size={15} aria-hidden="true" />
            <span>{locating ? 'Locating...' : 'Use GPS'}</span>
          </button>
        ) : null}
      </div>

      {errorMsg ? (
        <p
          role="alert"
          style={{
            margin: '6px 0 0',
            fontSize: '0.78rem',
            fontWeight: 600,
            color: '#b91c1c',
          }}
        >
          {errorMsg}
        </p>
      ) : null}

      {pendingApproximatePlace ? (
        <div
          role="alertdialog"
          aria-label="Confirm approximate browser location"
          style={{
            marginTop: '8px',
            padding: '10px 12px',
            borderRadius: '12px',
            border: '1px solid #fcd34d',
            backgroundColor: '#fffbeb',
            color: '#78350f',
            fontSize: '0.78rem',
            lineHeight: 1.45,
          }}
        >
          <p style={{ margin: '0 0 6px', fontWeight: 700 }}>
            Low-accuracy location detected (±
            {Math.round(pendingApproximatePlace.accuracyMeters)} m):{' '}
            {pendingApproximatePlace.place.area}
          </p>
          <p style={{ margin: '0 0 8px' }}>
            {pendingApproximatePlace.isNetworkEstimated
              ? DESKTOP_ACCURACY_DISCLAIMER
              : 'Browser location accuracy exceeds 100 m and may not match your exact street.'}
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setQuery(pendingApproximatePlace.place.label);
                onSelectPlace(pendingApproximatePlace.place);
                setPendingApproximatePlace(null);
              }}
              style={{
                border: '1px solid #d97706',
                backgroundColor: '#ffffff',
                color: '#92400e',
                borderRadius: '8px',
                padding: '4px 10px',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Use approximate location anyway
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingApproximatePlace(null);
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
              Discard &amp; search manually
            </button>
          </div>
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
                  onSelectPlace(preset);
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

