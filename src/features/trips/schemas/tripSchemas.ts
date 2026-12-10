import {
  getTodayIsoDate,
  VOICE_SUGGESTIONS,
} from '@/features/trips/constants';
import type {
  PassengerCategory,
  RoutePreference,
  TripDraftInput,
} from '@/features/trips/types';
import type { ValidationResult } from '@/features/auth/schemas/authSchemas';

export function formatTime24To12(time24: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24 || '8:00 AM';
  const hourNum = Number(match[1]);
  const mins = match[2];
  const period = hourNum >= 12 ? 'PM' : 'AM';
  const hour12 = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${hour12}:${mins} ${period}`;
}

export function validateTripDraft(
  draft: TripDraftInput,
): ValidationResult<TripDraftInput> {
  const fieldErrors: Record<string, string> = {};

  const pickupName = draft.pickup.name.trim();
  const pickupAddress = draft.pickup.address.trim();
  const dropName = draft.drop.name.trim();
  const dropAddress = draft.drop.address.trim();

  if (pickupName.length < 2) {
    fieldErrors.pickupName = 'Pickup location name is required.';
  }
  if (pickupAddress.length < 3) {
    fieldErrors.pickupAddress = 'Pickup area/address is required.';
  }
  if (dropName.length < 2) {
    fieldErrors.dropName = 'Drop location name is required.';
  }
  if (dropAddress.length < 3) {
    fieldErrors.dropAddress = 'Drop area/address is required.';
  }
  if (
    pickupName &&
    dropName &&
    pickupName.toLowerCase() === dropName.toLowerCase()
  ) {
    fieldErrors.dropName = 'Drop location must be different from pickup.';
  }

  if (!draft.departureDate) {
    fieldErrors.departureDate = 'Departure date is required.';
  }

  if (!/^\d{2}:\d{2}$/.test(draft.departureTime.trim())) {
    fieldErrors.departureTime = 'Select a valid departure time.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      fieldErrors,
      formError: 'Please review the highlighted trip details before continuing.',
    };
  }

  return {
    success: true,
    fieldErrors: {},
    data: {
      ...draft,
      pickup: { name: pickupName, address: pickupAddress },
      drop: { name: dropName, address: dropAddress },
      instructions: draft.instructions.trim(),
    },
  };
}

/**
 * Frontend-only demonstration parser for voice transcripts.
 * Never claims real NLP or geocoded route accuracy.
 */
export function parseVoiceTranscriptToDraft(
  transcript: string,
  baseDate = getTodayIsoDate(),
): { draft: TripDraftInput; demoDistanceKm: string } {
  const trimmed = transcript.trim();
  const lower = trimmed.toLowerCase();

  // Check exact/near match with sample suggestions first
  const matchedSuggestion = VOICE_SUGGESTIONS.find(
    (s) => s.command.toLowerCase() === lower,
  );
  if (matchedSuggestion) {
    return {
      demoDistanceKm: matchedSuggestion.demoDistanceKm,
      draft: {
        pickup: matchedSuggestion.parsedDraft.pickup ?? {
          name: 'St. Xavier School',
          address: 'Jhansi, Civil Lines',
        },
        drop: matchedSuggestion.parsedDraft.drop ?? {
          name: 'Bundelkhand University',
          address: 'Jhansi, Banda Road',
        },
        departureDate: baseDate,
        departureTime: matchedSuggestion.parsedDraft.departureTime ?? '08:00',
        passengerCategory:
          matchedSuggestion.parsedDraft.passengerCategory ?? 'STUDENTS',
        routePreference:
          matchedSuggestion.parsedDraft.routePreference ?? 'AUTO',
        instructions: matchedSuggestion.parsedDraft.instructions ?? '',
      },
    };
  }

  // Lightweight regex extraction for spoken "from X to Y at H(:MM) AM/PM"
  const fromToMatch = /from\s+(.+?)\s+to\s+(.+?)(?:\s+at|\s+via|\s+for|$)/i.exec(
    trimmed,
  );
  const pickupName = fromToMatch?.[1]?.trim() || 'Campus Pickup Stop';
  const dropName = fromToMatch?.[2]?.trim() || 'University Main Gate';

  let departureTime = '08:00';
  const timeMatch = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(trimmed);
  if (timeMatch) {
    let hr = Number(timeMatch[1]);
    const min = timeMatch[2] ?? '00';
    const mer = (timeMatch[3] ?? 'am').toLowerCase();
    if (mer === 'pm' && hr < 12) hr += 12;
    if (mer === 'am' && hr === 12) hr = 0;
    departureTime = `${String(hr).padStart(2, '0')}:${min}`;
  } else if (lower.includes('evening')) {
    departureTime = '17:30';
  } else if (lower.includes('afternoon')) {
    departureTime = '14:00';
  } else if (lower.includes('morning')) {
    departureTime = '07:30';
  }

  let passengerCategory: PassengerCategory = 'STUDENTS';
  if (lower.includes('staff') || lower.includes('faculty')) {
    passengerCategory = 'STAFF';
  } else if (lower.includes('general') || lower.includes('everyone')) {
    passengerCategory = 'GENERAL';
  }

  let routePreference: RoutePreference = 'AUTO';
  if (lower.includes('fastest') || lower.includes('quick')) {
    routePreference = 'FASTEST';
  } else if (lower.includes('shortest')) {
    routePreference = 'SHORTEST';
  }

  return {
    demoDistanceKm: '5.4 km',
    draft: {
      pickup: {
        name: pickupName,
        address: 'Jhansi, Demo Pickup Area',
      },
      drop: {
        name: dropName,
        address: 'Jhansi, Demo Drop Area',
      },
      departureDate: baseDate,
      departureTime,
      passengerCategory,
      routePreference,
      instructions: 'Detected from voice transcript (Demo)',
    },
  };
}

