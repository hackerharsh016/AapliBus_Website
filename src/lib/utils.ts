import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Language } from '@/types/app';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Convert 24-hour "HH:MM" string to user-friendly 12-hour format (e.g., "06:40 AM", "01:25 PM").
 * Original 24-hour string remains preserved in the database.
 */
export function formatTime12h(timeHhmm: string): string {
  const parts = timeHhmm.split(':');
  if (parts.length !== 2) return timeHhmm;
  const hour24 = Number.parseInt(parts[0], 10);
  const minute = Number.parseInt(parts[1], 10);
  if (Number.isNaN(hour24) || Number.isNaN(minute)) return timeHhmm;

  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

export function parseTimeMinutes(timeHhmm: string): number {
  const parts = timeHhmm.split(':');
  if (parts.length !== 2) return 0;
  const hour = Number.parseInt(parts[0], 10);
  const minute = Number.parseInt(parts[1], 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return 0;
  return hour * 60 + minute;
}

export type TimePeriodFilter = 'all' | 'morning' | 'afternoon' | 'evening';

export function matchesTimePeriod(
  timeMinutes: number,
  period: TimePeriodFilter,
): boolean {
  switch (period) {
    case 'morning':
      return timeMinutes < 12 * 60;
    case 'afternoon':
      return timeMinutes >= 12 * 60 && timeMinutes < 17 * 60;
    case 'evening':
      return timeMinutes >= 17 * 60;
    default:
      return true;
  }
}

/**
 * Haversine distance in kilometers between two WGS84 coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * Pick primary display text based on selected UI language while keeping fallback intact.
 */
export function pickLocalized(
  language: Language,
  english: string,
  marathi: string,
): { primary: string; secondary: string } {
  if (language === 'mr') {
    return { primary: marathi || english, secondary: english };
  }
  return { primary: english || marathi, secondary: marathi };
}
