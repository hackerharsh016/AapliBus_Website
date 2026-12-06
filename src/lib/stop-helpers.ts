import type { AutocompleteOption } from '@/components/ui/GlassAutocomplete';
import type { StopSummary } from '@/db/types';
import { pickLocalized } from '@/lib/utils';
import type { Language } from '@/types/app';

/**
 * Counts how many records share the same English stop name so duplicate labels
 * (Kadamwadi, Kagal, Sugarmill) display a disambiguating stop ID badge.
 */
export function buildStopAutocompleteOptions(
  stops: StopSummary[],
  language: Language,
): AutocompleteOption[] {
  const exactPairCounts = new Map<string, number>();
  for (const s of stops) {
    const pairKey = `${s.stop_name_english.trim().toLowerCase()}||${s.stop_name_marathi.trim()}`;
    exactPairCounts.set(pairKey, (exactPairCounts.get(pairKey) ?? 0) + 1);
  }

  const seenPairCounts = new Map<string, number>();

  return stops.map((stop) => {
    const pairKey = `${stop.stop_name_english.trim().toLowerCase()}||${stop.stop_name_marathi.trim()}`;
    const totalIdentical = exactPairCounts.get(pairKey) ?? 1;
    const occurrence = (seenPairCounts.get(pairKey) ?? 0) + 1;
    seenPairCounts.set(pairKey, occurrence);

    const { primary, secondary } = pickLocalized(
      language,
      stop.stop_name_english,
      stop.stop_name_marathi,
    );

    return {
      id: stop.stop_id,
      labelPrimary: primary,
      labelSecondary: secondary,
      badge: totalIdentical > 1 ? `#${occurrence}` : undefined,
      meta: `${stop.route_count} ${language === 'mr' ? 'मार्ग' : 'routes'}`,
      searchText: `${stop.stop_name_english} ${stop.stop_name_marathi}`,
    };
  });
}

export function getDuplicateEnglishStopSet(stops: StopSummary[]): Set<string> {
  const counts = new Map<string, number>();
  for (const s of stops) {
    const key = s.stop_name_english.trim().toLowerCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const duplicates = new Set<string>();
  for (const [key, count] of counts.entries()) {
    if (count > 1) duplicates.add(key);
  }
  return duplicates;
}
