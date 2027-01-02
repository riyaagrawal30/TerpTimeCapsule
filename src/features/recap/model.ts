import type { CheckinStat, Recap, StatKey } from '@/lib/types';

export type RevealedRecap = Extract<Recap, { status: 'revealed' }>;

export const checkinStats: { key: CheckinStat; label: string }[] = [
  { key: 'classes_skipped', label: 'Classes skipped' },
  { key: 'nights_out', label: 'Nights out' },
  { key: 'nights_regretted', label: 'Nights I wish I’d stayed in' },
  { key: 'all_nighters', label: 'All-nighters' },
  { key: 'doordashes', label: 'DoorDash orders' },
];

export const shareStats: { key: StatKey; label: string }[] = [
  ...checkinStats, { key: 'memories_by_place', label: 'Memories by place' },
];

export function shareValues(recap: RevealedRecap) {
  return [
    ...checkinStats.flatMap(({ key, label }) => {
      const value = recap.checkinTotals[key];
      return value == null ? [] : [{ key, label, value }];
    }),
    { key: 'memories_by_place' as const, label: 'Place-tagged memories',
      value: recap.placeCounts.reduce((sum, place) => sum + place.count, 0) },
  ];
}
