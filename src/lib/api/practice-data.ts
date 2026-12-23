// PRACTICE DATA ONLY. Owner: Theeksha.
// Fake data so everyone can build screens before the real database exists.
// It lives in memory: changes last until the app reloads. Nothing here is ever sent anywhere.
// Each shared function swaps to the real database one at a time (PRD.md, Theeksha step 6).

import type {
  CheckinNumbers,
  CheckinStat,
  FillLevel,
  Place,
  Prediction,
  Prompt,
  RecapEntry,
  StatKey,
  UserId,
} from '@/lib/types';
import { TIME_ZONE } from '@/lib/config';

// To see recaps and comparisons with practice data, make a file named .env.local in the main
// project folder containing EXPO_PUBLIC_PRACTICE_REVEALED=true, then reload the app.
// .env.local is never committed. This switch only affects practice data. The real lock
// depends only on reveal_at on the server, so no setting in the app can skip it.
export const PRACTICE_REVEALED = process.env.EXPO_PUBLIC_PRACTICE_REVEALED === 'true';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Pretend network delay, so loading states show up while you build. */
export function wait(ms = 300): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let nextId = 1000;
export function makeId(prefix: string): string {
  nextId += 1;
  return `${prefix}-${nextId}`;
}

/** Today's date as YYYY-MM-DD in UMD's time zone. */
function dateInTimeZone(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date);
}

// ---------- Semester ----------

const now = Date.now();

export const practiceSemester = PRACTICE_REVEALED
  ? {
      // A finished semester: started about 4 months ago, revealed yesterday.
      id: 'practice-semester-revealed',
      name: 'Practice semester (revealed)',
      startsOn: dateInTimeZone(new Date(now - 117 * DAY_MS)),
      revealAt: new Date(now - DAY_MS).toISOString(),
    }
  : {
      // A semester in its first week, revealing on the proposed reveal day, May 21.
      id: 'practice-semester',
      name: 'Practice semester',
      startsOn: dateInTimeZone(new Date(now - 2 * DAY_MS)),
      revealAt: '2027-05-21T04:00:00.000Z', // midnight in New York
    };

export const practiceCapsuleId = 'practice-capsule';

// ---------- People ----------

export const me = {
  userId: 'practice-me' as UserId,
  displayName: 'You',
  friendCode: 'TERP42',
};

type PracticePerson = {
  userId: UserId;
  displayName: string;
  friendCode: string;
  entryCount: number;
};

export const people: PracticePerson[] = [
  { userId: 'practice-alex', displayName: 'Alex', friendCode: 'ALEX01', entryCount: 23 },
  { userId: 'practice-jordan', displayName: 'Jordan', friendCode: 'JRDN02', entryCount: 7 },
  { userId: 'practice-sam', displayName: 'Sam', friendCode: 'SAMM03', entryCount: 0 },
  { userId: 'practice-casey', displayName: 'Casey', friendCode: 'CASE04', entryCount: 12 },
  { userId: 'practice-morgan', displayName: 'Morgan', friendCode: 'MRGN05', entryCount: 40 },
  { userId: 'practice-taylor', displayName: 'Taylor', friendCode: 'TAYL06', entryCount: 3 },
];

export type PracticeFriendship = {
  id: string;
  requesterId: UserId;
  addresseeId: UserId;
  status: 'pending' | 'accepted';
};

export const friendships: PracticeFriendship[] = [
  { id: 'fr-1', requesterId: me.userId, addresseeId: 'practice-alex', status: 'accepted' },
  { id: 'fr-2', requesterId: 'practice-jordan', addresseeId: me.userId, status: 'accepted' },
  { id: 'fr-3', requesterId: me.userId, addresseeId: 'practice-sam', status: 'accepted' },
  { id: 'fr-4', requesterId: 'practice-casey', addresseeId: me.userId, status: 'pending' },
  { id: 'fr-5', requesterId: me.userId, addresseeId: 'practice-morgan', status: 'pending' },
];

/** Pairs of [blocker, blocked]. */
export const blocks: [UserId, UserId][] = [];

export const reports: { aboutUserId: UserId; reason: string; details?: string }[] = [];

// ---------- Places and prompts ----------

export const places: Place[] = [
  { id: 'place-mckeldin-library', name: 'McKeldin Library' },
  { id: 'place-mckeldin-mall', name: 'McKeldin Mall' },
  { id: 'place-stamp', name: 'Stamp Student Union' },
  { id: 'place-eppley', name: 'Eppley Recreation Center' },
  { id: 'place-hornbake', name: 'Hornbake Library' },
  { id: 'place-iribe', name: 'Iribe Center' },
  { id: 'place-south-dining', name: 'South Campus Dining Hall' },
  { id: 'place-the-diner', name: 'The Diner' },
  { id: 'place-xfinity', name: 'Xfinity Center' },
  { id: 'place-route-1', name: 'Route 1' },
];

// The example prompts from PRD.md. Riya writes the real weekly prompts.
export const prompts: Prompt[] = [
  { id: 'prompt-1', weekNumber: 1, text: 'Show your desk right now.' },
  { id: 'prompt-2', weekNumber: 2, text: 'Record the sound of your dining hall.' },
  { id: 'prompt-3', weekNumber: 3, text: 'Record 10 seconds of your walk to class.' },
  { id: 'prompt-4', weekNumber: 4, text: 'First snow on McKeldin Mall.' },
];

// ---------- My capsule ----------

function practiceEntry(
  n: number,
  type: RecapEntry['type'],
  text: string | null,
  placeIndex: number | null,
  extra: Partial<RecapEntry> = {},
): RecapEntry {
  const place = placeIndex === null ? null : places[placeIndex];
  return {
    id: `entry-${n}`,
    type,
    text,
    // Stand-in pictures. Real media will come from a private bucket through expiring links.
    mediaUrl: type === 'photo' ? `https://picsum.photos/seed/capsule${n}/600/800` : null,
    placeId: place?.id ?? null,
    placeName: place?.name ?? null,
    promptId: null,
    isBadDay: false,
    shared: false,
    createdAt: new Date(now - (40 - n) * 2 * DAY_MS).toISOString(),
    ...extra,
  };
}

/** My entries. Only getRecap may hand these out, and only after the reveal. */
export const myEntries: RecapEntry[] = [
  practiceEntry(1, 'photo', 'Move-in day chaos', 1, { promptId: 'prompt-1' }),
  practiceEntry(2, 'text', 'Found the quiet floor. Telling no one.', 0),
  practiceEntry(3, 'photo', null, 6, { promptId: 'prompt-2' }),
  practiceEntry(4, 'voice', null, null, { isBadDay: true }),
  practiceEntry(5, 'photo', 'First snow!', 1, { promptId: 'prompt-4' }),
  practiceEntry(6, 'video', null, 3),
  practiceEntry(7, 'text', 'Survived my first midterm.', 0),
  practiceEntry(8, 'photo', 'Late night at the Diner', 7),
  practiceEntry(9, 'voice', null, 2),
  practiceEntry(10, 'photo', null, 0),
  practiceEntry(11, 'text', 'Game day.', 8),
  practiceEntry(12, 'photo', 'Last day of classes', 1),
];

/** Week number → that week's check-in. */
export const myCheckins = new Map<number, CheckinNumbers>([
  [1, { classes_skipped: 0, nights_out: 2, nights_regretted: 0, all_nighters: 0, doordashes: 1 }],
  [2, { classes_skipped: 1, nights_out: 1, nights_regretted: 1, all_nighters: null, doordashes: 3 }],
  [3, { classes_skipped: null, nights_out: 3, nights_regretted: 1, all_nighters: 1, doordashes: 2 }],
]);

export const myPredictions: Prediction[] = [
  { id: 'pred-1', question: 'What GPA will you end with?', answer: '3.6', cameTrue: null },
  { id: 'pred-2', question: 'Which class will you hate?', answer: 'Organic chemistry', cameTrue: null },
  { id: 'pred-3', question: 'How many times will you go to Eppley?', answer: '30', cameTrue: null },
];
export function replaceMyPredictions(next: Prediction[]): void {
  myPredictions.splice(0, myPredictions.length, ...next);
}

/** Which stats I share with friends. All off except memories by place (PRD.md). */
export const myStatShares: Record<StatKey, boolean> = {
  classes_skipped: false,
  nights_out: false,
  nights_regretted: false,
  all_nighters: false,
  doordashes: false,
  memories_by_place: true,
};

// ---------- Friends' recaps (what they chose to share) ----------

type FriendRecapData = {
  sharedEntries: RecapEntry[];
  checkinTotals: Record<CheckinStat, number | null>;
  placeCounts: { placeId: string; count: number }[];
  statShares: Record<StatKey, boolean>;
};

export const friendRecaps: Record<UserId, FriendRecapData> = {
  'practice-alex': {
    sharedEntries: [
      practiceEntry(101, 'photo', 'Library grind', 0, { shared: true }),
      practiceEntry(102, 'text', 'Best burrito on Route 1', 9, { shared: true }),
    ],
    checkinTotals: { classes_skipped: 4, nights_out: 20, nights_regretted: 3, all_nighters: 2, doordashes: 15 },
    placeCounts: [
      { placeId: 'place-mckeldin-library', count: 9 },
      { placeId: 'place-route-1', count: 4 },
    ],
    statShares: {
      classes_skipped: false,
      nights_out: true,
      nights_regretted: false,
      all_nighters: true,
      doordashes: true,
      memories_by_place: true,
    },
  },
  'practice-jordan': {
    sharedEntries: [],
    checkinTotals: { classes_skipped: null, nights_out: 5, nights_regretted: null, all_nighters: 0, doordashes: 8 },
    placeCounts: [{ placeId: 'place-eppley', count: 3 }],
    statShares: {
      classes_skipped: false,
      nights_out: false,
      nights_regretted: false,
      all_nighters: false,
      doordashes: false,
      memories_by_place: true,
    },
  },
  'practice-sam': {
    sharedEntries: [],
    checkinTotals: { classes_skipped: null, nights_out: null, nights_regretted: null, all_nighters: null, doordashes: null },
    placeCounts: [],
    statShares: {
      classes_skipped: false,
      nights_out: false,
      nights_regretted: false,
      all_nighters: false,
      doordashes: false,
      memories_by_place: false,
    },
  },
};

// ---------- Helpers ----------

/** Week 1 starts on startsOn. Returns 0 before the semester starts. */
export function weekNumberFor(startsOn: string, at: number = Date.now()): number {
  // Midnight at the start of startsOn in New York (close enough for practice data).
  const start = Date.parse(`${startsOn}T05:00:00.000Z`);
  if (at < start) return 0;
  return Math.floor((at - start) / (7 * DAY_MS)) + 1;
}

/** Fill level counts entries: 0, 1–4, 5–9, 10–19, 20–34, then 35 or more (PRD.md). */
export function fillLevelFromCount(count: number): FillLevel {
  if (count <= 0) return 0;
  if (count <= 4) return 1;
  if (count <= 9) return 2;
  if (count <= 19) return 3;
  if (count <= 34) return 4;
  return 5;
}
