'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { PlacesAutocompleteInput } from '@/components/maps/PlacesAutocompleteInput';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { FormField } from '@/components/ui/FormField';
import {
  PASSENGER_CATEGORY_LABELS,
  ROUTE_PREFERENCE_LABELS,
} from '@/features/trips/constants';
import { validateTripDraft } from '@/features/trips/schemas/tripSchemas';
import type {
  PassengerCategory,
  RoutePreference,
  TripDraftInput,
} from '@/features/trips/types';
import styles from './EditTripForm.module.css';

export interface EditTripFormProps {
  mode: 'EDIT' | 'MANUAL';
  initialDraft: TripDraftInput;
  onSave: (nextDraft: TripDraftInput) => void;
  onCancel: () => void;
}

export function EditTripForm({
  mode,
  initialDraft,
  onSave,
  onCancel,
}: EditTripFormProps) {
  const [values, setValues] = useState<TripDraftInput>(initialDraft);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const clearErr = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const check = validateTripDraft(values);
    if (!check.success || !check.data) {
      setFieldErrors(check.fieldErrors);
      setFormError(check.formError ?? null);
      return;
    }

    setFieldErrors({});
    onSave(check.data);
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-form-title"
    >
      <div className={styles.modal}>
        <div className={styles.header}>
          <div>
            <h2 id="trip-form-title" className={styles.title}>
              {mode === 'MANUAL' ? 'Enter Trip Details' : 'Edit Trip Details'}
            </h2>
            <p className={styles.subtitle}>
              {mode === 'MANUAL'
                ? 'Type your pickup, drop, schedule, and route preference manually.'
                : 'Refine detected locations, schedule, or instructions.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className={styles.closeBtn}
            aria-label="Close form"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <ErrorMessage message={formError} />

          <div className={styles.row2}>
            <PlacesAutocompleteInput
              id="trip-pickup-search"
              label="Search Pickup (Google Places / GPS)"
              value={values.pickup.name}
              placeholder="Search verified pickup location..."
              allowCurrentLocation
              onInputChange={(text) => {
                setValues((prev) => ({
                  ...prev,
                  pickup: { ...prev.pickup, name: text, coordinates: undefined },
                }));
                clearErr('pickupName');
              }}
              onSelectPlace={(place) => {
                setValues((prev) => ({
                  ...prev,
                  pickup: {
                    name: place.label,
                    address: place.area || place.label,
                    coordinates: place.coordinates,
                  },
                }));
                clearErr('pickupName');
                clearErr('pickupAddress');
              }}
            />
            <PlacesAutocompleteInput
              id="trip-drop-search"
              label="Search Drop (Google Places)"
              value={values.drop.name}
              placeholder="Search verified drop destination..."
              locationBias={values.pickup.coordinates}
              onInputChange={(text) => {
                setValues((prev) => ({
                  ...prev,
                  drop: { ...prev.drop, name: text, coordinates: undefined },
                }));
                clearErr('dropName');
              }}
              onSelectPlace={(place) => {
                setValues((prev) => ({
                  ...prev,
                  drop: {
                    name: place.label,
                    address: place.area || place.label,
                    coordinates: place.coordinates,
                  },
                }));
                clearErr('dropName');
                clearErr('dropAddress');
              }}
            />
          </div>

          <div className={styles.row2}>
            <FormField
              id="trip-pickup-name"
              label="Pickup Location"
              required
              error={fieldErrors.pickupName}
            >
              <input
                id="trip-pickup-name"
                type="text"
                placeholder="e.g. St. Xavier School"
                value={values.pickup.name}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    pickup: { ...prev.pickup, name: e.target.value },
                  }));
                  clearErr('pickupName');
                }}
                className={styles.input}
              />
            </FormField>

            <FormField
              id="trip-pickup-addr"
              label="Pickup Area / Address"
              required
              error={fieldErrors.pickupAddress}
            >
              <input
                id="trip-pickup-addr"
                type="text"
                placeholder="e.g. Jhansi, Civil Lines"
                value={values.pickup.address}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    pickup: { ...prev.pickup, address: e.target.value },
                  }));
                  clearErr('pickupAddress');
                }}
                className={styles.input}
              />
            </FormField>
          </div>

          <div className={styles.row2}>
            <FormField
              id="trip-drop-name"
              label="Drop Location"
              required
              error={fieldErrors.dropName}
            >
              <input
                id="trip-drop-name"
                type="text"
                placeholder="e.g. Bundelkhand University"
                value={values.drop.name}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    drop: { ...prev.drop, name: e.target.value },
                  }));
                  clearErr('dropName');
                }}
                className={styles.input}
              />
            </FormField>

            <FormField
              id="trip-drop-addr"
              label="Drop Area / Address"
              required
              error={fieldErrors.dropAddress}
            >
              <input
                id="trip-drop-addr"
                type="text"
                placeholder="e.g. Jhansi, Banda Road"
                value={values.drop.address}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    drop: { ...prev.drop, address: e.target.value },
                  }));
                  clearErr('dropAddress');
                }}
                className={styles.input}
              />
            </FormField>
          </div>

          <div className={styles.row2}>
            <FormField
              id="trip-date"
              label="Departure Date"
              required
              error={fieldErrors.departureDate}
            >
              <input
                id="trip-date"
                type="date"
                value={values.departureDate}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    departureDate: e.target.value,
                  }));
                  clearErr('departureDate');
                }}
                className={styles.input}
              />
            </FormField>

            <FormField
              id="trip-time"
              label="Departure Time"
              required
              error={fieldErrors.departureTime}
            >
              <input
                id="trip-time"
                type="time"
                value={values.departureTime}
                onChange={(e) => {
                  setValues((prev) => ({
                    ...prev,
                    departureTime: e.target.value,
                  }));
                  clearErr('departureTime');
                }}
                className={styles.input}
              />
            </FormField>
          </div>

          <div className={styles.row2}>
            <FormField id="trip-passengers" label="Target Passengers" required>
              <select
                id="trip-passengers"
                value={values.passengerCategory}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    passengerCategory: e.target.value as PassengerCategory,
                  }))
                }
                className={styles.input}
              >
                {Object.entries(PASSENGER_CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="trip-route" label="Route Preference" required>
              <select
                id="trip-route"
                value={values.routePreference}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    routePreference: e.target.value as RoutePreference,
                  }))
                }
                className={styles.input}
              >
                {Object.entries(ROUTE_PREFERENCE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField
            id="trip-instructions"
            label="Additional Trip Instructions (Optional)"
          >
            <textarea
              id="trip-instructions"
              rows={2}
              placeholder="Any pickup gate or stop notes..."
              value={values.instructions}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, instructions: e.target.value }))
              }
              className={styles.textarea}
            />
          </FormField>

          <div className={styles.actions}>
            <SecondaryButton size="md" onClick={onCancel}>
              Cancel
            </SecondaryButton>
            <PrimaryButton type="submit" variant="driver" size="md">
              {mode === 'MANUAL' ? 'Continue' : 'Save Changes'}
            </PrimaryButton>
          </div>
        </form>
      </div>
    </div>
  );
}

