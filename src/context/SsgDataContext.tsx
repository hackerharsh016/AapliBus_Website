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
