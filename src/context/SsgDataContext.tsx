import * as React from 'react';
import type {
  DestinationGroup,
  StopDetail,
  StopSummary,
} from '@/db/types';

export interface SsgPreloadedData {
  stops: StopSummary[];
  destinations: DestinationGroup[];
  stopDetailsById: Record<string, StopDetail>;
}

export const SsgDataContext = React.createContext<SsgPreloadedData | null>(null);

export function useSsgData(): SsgPreloadedData | null {
  return React.useContext(SsgDataContext);
}

/** Looks up a pre-rendered stop detail case-insensitively (handles lowercased canonical URLs). */
export function getSsgStopDetail(
  ssgData: SsgPreloadedData | null,
  stopId: string | undefined,
): StopDetail | null {
  if (!ssgData || !stopId) return null;
  const cleanId = stopId.replace(/\/+$/, '');
  const direct = ssgData.stopDetailsById[cleanId];
  if (direct) return direct;
  const lower = cleanId.toLowerCase();
  for (const [key, detail] of Object.entries(ssgData.stopDetailsById)) {
    if (key.toLowerCase() === lower) {
      return detail;
    }
  }
  return null;
}
