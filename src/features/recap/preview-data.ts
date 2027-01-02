// Fictional, in-memory design samples. Never connected to a person's capsule.
import type { ComparisonRow, RecapEntry, StatKey } from '@/lib/types';
import type { RevealedRecap } from './model';
import { checkinStats } from './model';

const entries: RecapEntry[] = [
  { id: 'sample-1', type: 'photo', text: 'The first sunny afternoon on the mall.',
    mediaUrl: null, placeId: 'library', placeName: 'McKeldin Library', promptId: null, isBadDay: false, shared: false, createdAt: '2026-09-03T16:00:00Z' },
  { id: 'sample-2', type: 'video', text: 'Caught the last of the sunset on our walk back.',
    mediaUrl: null, placeId: 'mall', placeName: 'McKeldin Mall', promptId: null, isBadDay: false, shared: true, createdAt: '2026-10-13T16:00:00Z' },
  { id: 'sample-3', type: 'text', text: 'Tried a new study spot and stayed for the sunset.',
    mediaUrl: null, placeId: 'library', placeName: 'McKeldin Library', promptId: null, isBadDay: false, shared: false, createdAt: '2026-11-04T16:00:00Z' },
  { id: 'sample-4', type: 'text', text: 'Finished the group project and celebrated with a long lunch.',
    mediaUrl: null, placeId: 'mall', placeName: 'McKeldin Mall', promptId: null, isBadDay: false, shared: false, createdAt: '2026-12-08T16:00:00Z' },
];

// Original illustrations used only by the design preview.
export const sampleMedia = {
  photo: require('../../../assets/recap/campus-postcard.jpg'),
  video: require('../../../assets/recap/campus-evening.mp4'),
  videoPoster: require('../../../assets/recap/sunset-postcard.jpg'),
};

let sample: RevealedRecap = {
  status: 'revealed', userId: 'sample-me', displayName: 'You', isMine: true, entries,
  checkinTotals: { classes_skipped: 1, nights_out: 3, nights_regretted: 0, all_nighters: 2, doordashes: 4 },
  placeCounts: [{ placeId: 'library', placeName: 'McKeldin Library', count: 2 }, { placeId: 'mall', placeName: 'McKeldin Mall', count: 1 }],
  predictions: [{ id: 'sample-p', question: 'A class I’ll enjoy', answer: 'Art history', cameTrue: null }],
  statShares: { classes_skipped: false, nights_out: false, nights_regretted: false, all_nighters: false,
    doordashes: false, memories_by_place: true },
};

export function getSampleRecap(friend = false): RevealedRecap {
  if (!friend) return sample;
  const friendTotals = { classes_skipped: 2, nights_out: 1, nights_regretted: 1, all_nighters: 0, doordashes: 3 };
  return { ...sample, userId: 'sample-friend', displayName: 'Alex', isMine: false,
    entries: sample.entries.filter((entry) => entry.shared && !entry.isBadDay),
    checkinTotals: Object.fromEntries(checkinStats.filter(({ key }) => sample.statShares?.[key])
      .map(({ key }) => [key, friendTotals[key]])),
    predictions: [], statShares: null,
    placeCounts: sample.statShares?.memories_by_place ? sample.placeCounts.map((place) => ({ ...place, count: 1 })) : [] };
}
export function updateSampleEntry(id: string, shared: boolean) {
  sample = { ...sample, entries: sample.entries.map((entry) => entry.id === id ? { ...entry, shared } : entry) };
}
export function updateSampleStat(key: StatKey, shared: boolean) {
  if (sample.statShares) sample = { ...sample, statShares: { ...sample.statShares, [key]: shared } };
}
export function sampleComparison(): ComparisonRow[] {
  const friend = getSampleRecap(true);
  return [
    ...checkinStats.flatMap(({ key }) => {
      const mine = sample.checkinTotals[key];
      const theirs = friend.checkinTotals[key];
      return mine != null && theirs != null ? [{ stat: key, mine, theirs }] : [];
    }),
    ...(sample.statShares?.memories_by_place
      ? sample.placeCounts.map((place) => ({ stat: 'memories_by_place' as const, placeName: place.placeName, mine: place.count, theirs: 1 }))
      : []),
  ];
}
export const sampleFriend = { userId: 'sample-friend', displayName: 'Alex', fillLevel: 3 as const };
