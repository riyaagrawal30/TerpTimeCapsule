// PRACTICE versions of the shared functions. Owner: Theeksha.
// index.ts uses these on phones without login settings (.env.local). Same names, inputs and
// outputs as the real versions in real-api.ts.

import type {
  BlockedPerson,
  CheckinNumbers,
  CheckinStat,
  CheckinTotals,
  ComparisonRow,
  CurrentCapsule,
  FillLevel,
  FriendsList,
  NewEntry,
  Place,
  PlaceCount,
  PredictionAnswer,
  Prompt,
  Recap,
  RecapEntry,
  ReportInput,
  StatKey,
  UserId,
} from '@/lib/types';
import * as practice from './practice-data';

const CHECKIN_STATS: CheckinStat[] = [
  'classes_skipped',
  'nights_out',
  'nights_regretted',
  'all_nighters',
  'doordashes',
];

// ---------- Private helpers (practice versions) ----------

function isRevealed(): boolean {
  return Date.now() >= Date.parse(practice.practiceSemester.revealAt);
}

function isBlockedEitherWay(a: UserId, b: UserId): boolean {
  return practice.blocks.some(
    ([blocker, blocked]) => (blocker === a && blocked === b) || (blocker === b && blocked === a),
  );
}

function friendshipWith(userId: UserId) {
  return practice.friendships.find(
    (f) =>
      (f.requesterId === practice.me.userId && f.addresseeId === userId) ||
      (f.requesterId === userId && f.addresseeId === practice.me.userId),
  );
}

function isAcceptedFriend(userId: UserId): boolean {
  return friendshipWith(userId)?.status === 'accepted' && !isBlockedEitherWay(practice.me.userId, userId);
}

function personById(userId: UserId) {
  return practice.people.find((p) => p.userId === userId);
}

function myCheckinTotals(): CheckinTotals {
  const totals = {} as CheckinTotals;
  for (const stat of CHECKIN_STATS) {
    let sum: number | null = null;
    for (const week of practice.myCheckins.values()) {
      const value = week[stat];
      if (value !== null) sum = (sum ?? 0) + value;
    }
    totals[stat] = sum;
  }
  return totals;
}

/** Counts entries by place, most first. */
function countByPlace(entries: RecapEntry[]): PlaceCount[] {
  const counts = new Map<string, PlaceCount>();
  for (const entry of entries) {
    if (!entry.placeId || !entry.placeName) continue;
    const current = counts.get(entry.placeId);
    if (current) current.count += 1;
    else counts.set(entry.placeId, { placeId: entry.placeId, placeName: entry.placeName, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count);
}

function placeName(placeId: string): string {
  return practice.places.find((p) => p.id === placeId)?.name ?? 'Somewhere on campus';
}

function requireRevealed(): void {
  if (!isRevealed()) throw new Error('This opens on reveal day.');
}

// ---------- Capsule ----------

/** Semester, week number, reveal time and whether it is revealed. Used by everyone. */
export async function getCurrentCapsule(): Promise<CurrentCapsule> {
  await practice.wait();
  const s = practice.practiceSemester;
  return {
    capsuleId: practice.practiceCapsuleId,
    semesterId: s.id,
    semesterName: s.name,
    startsOn: s.startsOn,
    revealAt: s.revealAt,
    weekNumber: practice.weekNumberFor(s.startsOn),
    isRevealed: isRevealed(),
    isTestAccount: false,
  };
}

/** How full your capsule is, from 0 to 5. Used by Lily. */
export async function getMyFillLevel(): Promise<FillLevel> {
  await practice.wait();
  return practice.fillLevelFromCount(practice.myEntries.length);
}

// ---------- Entries (Mihika) ----------

/**
 * Uploads the media (if any) and saves an entry. Returns only the new entry's id, never the
 * entry itself, because entries can't be read before the reveal. Keep the id for Undo.
 */
export async function addEntry(entry: NewEntry): Promise<string> {
  await practice.wait(600);
  if (entry.type === 'text') {
    const text = entry.text?.trim() ?? '';
    if (!text) throw new Error('Write something first.');
    if (text.length > 500) throw new Error('Text entries can be up to 500 characters.');
  } else if (!entry.mediaUri) {
    throw new Error('Nothing was recorded. Try again.');
  }
  if (entry.placeId && !practice.places.some((p) => p.id === entry.placeId)) {
    throw new Error('That place is not on the list.');
  }

  const id = practice.makeId('entry');
  practice.myEntries.push({
    id,
    type: entry.type,
    text: entry.text?.trim() || null,
    // Practice data can't show a file from your phone later, so this stays empty.
    mediaUrl: null,
    placeId: entry.placeId ?? null,
    placeName: entry.placeId ? placeName(entry.placeId) : null,
    promptId: entry.promptId ?? null,
    isBadDay: entry.isBadDay ?? false,
    shared: false,
    createdAt: new Date().toISOString(),
  });
  return id;
}

/** Deletes one of your entries and its file. Works while locked, without showing the entry. */
export async function deleteEntry(id: string): Promise<void> {
  await practice.wait();
  const index = practice.myEntries.findIndex((e) => e.id === id);
  if (index === -1) throw new Error('That entry was already deleted or is not yours.');
  practice.myEntries.splice(index, 1);
}

/** Campus places to choose from. */
export async function getPlaces(): Promise<Place[]> {
  await practice.wait();
  return [...practice.places];
}

/** Saves your week 1 guesses, replacing any you saved before. Only allowed in week 1. */
export async function savePredictions(answers: PredictionAnswer[]): Promise<void> {
  await practice.wait();
  if (practice.weekNumberFor(practice.practiceSemester.startsOn) !== 1) {
    throw new Error('Predictions can only be saved in week 1.');
  }
  const filled = answers.filter((a) => a.answer.trim() !== '');
  if (filled.length === 0) throw new Error('Answer at least one question.');
  practice.replaceMyPredictions(
    filled.map((a) => ({
      id: practice.makeId('pred'),
      question: a.question,
      answer: a.answer.trim(),
      cameTrue: null,
    })),
  );
}

// ---------- Prompts and check-ins (Riya) ----------

/** The prompt for every week of the semester, in week order. */
export async function getPrompts(): Promise<Prompt[]> {
  await practice.wait();
  return [...practice.prompts].sort((a, b) => a.weekNumber - b.weekNumber);
}

/**
 * Saves one week's five numbers, replacing that week's earlier answers.
 * A skipped number must be null, never 0.
 */
export async function saveCheckin(week: number, numbers: CheckinNumbers): Promise<void> {
  await practice.wait();
  const currentWeek = practice.weekNumberFor(practice.practiceSemester.startsOn);
  if (!Number.isInteger(week) || week < 1 || week > currentWeek) {
    throw new Error('You can only check in for this week or earlier weeks.');
  }
  for (const stat of CHECKIN_STATS) {
    const value = numbers[stat];
    if (value !== null && (!Number.isInteger(value) || value < 0)) {
      throw new Error('Check-in numbers must be whole numbers, 0 or more.');
    }
  }
  practice.myCheckins.set(week, { ...numbers });
}

// ---------- Friends (Riya, Lily) ----------

/** Your short friend code, for invites. */
export async function getMyFriendCode(): Promise<string> {
  await practice.wait();
  return practice.me.friendCode;
}

/** Sends a friend request to the owner of this code. They confirm it. */
export async function sendFriendRequest(code: string): Promise<void> {
  await practice.wait();
  const cleaned = code.trim().toUpperCase();
  if (cleaned === practice.me.friendCode) throw new Error('That is your own code.');
  const person = practice.people.find((p) => p.friendCode === cleaned);
  // A blocked person looks the same as a wrong code, so nobody learns they were blocked.
  if (!person || isBlockedEitherWay(practice.me.userId, person.userId)) {
    throw new Error('No one has that friend code. Check it and try again.');
  }
  const existing = friendshipWith(person.userId);
  if (existing?.status === 'accepted') throw new Error(`You and ${person.displayName} are already friends.`);
  if (existing) throw new Error(`There is already a friend request between you and ${person.displayName}.`);
  practice.friendships.push({
    id: practice.makeId('fr'),
    requesterId: practice.me.userId,
    addresseeId: person.userId,
    status: 'pending',
  });
}

/** Accepts or declines a request someone sent you. Use the id from getFriends().pending. */
export async function answerFriendRequest(id: string, accept: boolean): Promise<void> {
  await practice.wait();
  const index = practice.friendships.findIndex(
    (f) => f.id === id && f.addresseeId === practice.me.userId && f.status === 'pending',
  );
  if (index === -1) throw new Error('That friend request is no longer waiting.');
  if (accept) practice.friendships[index].status = 'accepted';
  else practice.friendships.splice(index, 1);
}

/** Your friends with how full their capsules are (0–5), plus pending requests. */
export async function getFriends(): Promise<FriendsList> {
  await practice.wait();
  const list: FriendsList = { friends: [], pending: [] };
  for (const f of practice.friendships) {
    const otherId = f.requesterId === practice.me.userId ? f.addresseeId : f.requesterId;
    if (otherId === practice.me.userId) continue;
    if (f.requesterId !== practice.me.userId && f.addresseeId !== practice.me.userId) continue;
    if (isBlockedEitherWay(practice.me.userId, otherId)) continue;
    const person = personById(otherId);
    if (!person) continue;
    if (f.status === 'accepted') {
      list.friends.push({
        userId: person.userId,
        displayName: person.displayName,
        fillLevel: practice.fillLevelFromCount(person.entryCount),
      });
    } else {
      list.pending.push({
        id: f.id,
        direction: f.requesterId === practice.me.userId ? 'outgoing' : 'incoming',
        userId: person.userId,
        displayName: person.displayName,
      });
    }
  }
  return list;
}

// ---------- Recap and sharing (Lily) ----------

/**
 * Entries and stats for a recap: your own (pass your user id or 'me') or an accepted friend's.
 * Before the reveal it returns { status: 'locked' } and no entries at all.
 * A friend's recap holds only what they chose to share.
 */
export async function getRecap(userId: UserId | 'me'): Promise<Recap> {
  await practice.wait();
  const s = practice.practiceSemester;

  if (userId === 'me' || userId === practice.me.userId) {
    if (!isRevealed()) return { status: 'locked', revealAt: s.revealAt };
    return {
      status: 'revealed',
      userId: practice.me.userId,
      displayName: practice.me.displayName,
      isMine: true,
      entries: practice.myEntries.map((e) => ({ ...e })),
      checkinTotals: myCheckinTotals(),
      placeCounts: countByPlace(practice.myEntries),
      predictions: practice.myPredictions.map((p) => ({ ...p })),
      statShares: { ...practice.myStatShares },
    };
  }

  if (!isAcceptedFriend(userId)) throw new Error('You can only see recaps of your friends.');
  if (!isRevealed()) return { status: 'locked', revealAt: s.revealAt };

  const person = personById(userId);
  const data = practice.friendRecaps[userId];
  const checkinTotals: Partial<CheckinTotals> = {};
  if (data) {
    for (const stat of CHECKIN_STATS) {
      if (data.statShares[stat]) checkinTotals[stat] = data.checkinTotals[stat];
    }
  }
  return {
    status: 'revealed',
    userId,
    displayName: person?.displayName ?? 'Friend',
    isMine: false,
    entries: data ? data.sharedEntries.filter((e) => e.shared).map((e) => ({ ...e })) : [],
    checkinTotals,
    placeCounts:
      data && data.statShares.memories_by_place
        ? data.placeCounts.map((p) => ({ ...p, placeName: placeName(p.placeId) }))
        : [],
    predictions: [],
    statShares: null,
  };
}

/**
 * Chooses whether friends see one of your entries. Only after the reveal.
 * Bad day notes need their own choice: a "share all" button must skip entries with isBadDay.
 */
export async function setShared(entryId: string, shared: boolean): Promise<void> {
  await practice.wait();
  requireRevealed();
  const entry = practice.myEntries.find((e) => e.id === entryId);
  if (!entry) throw new Error('That entry was deleted or is not yours.');
  entry.shared = shared;
}

/** Chooses whether friends see one of your stats in comparisons. */
export async function setStatShared(stat: StatKey, shared: boolean): Promise<void> {
  await practice.wait();
  if (!(stat in practice.myStatShares)) throw new Error('That stat does not exist.');
  practice.myStatShares[stat] = shared;
}

/** Marks one of your predictions right or wrong. Only after the reveal. */
export async function scorePrediction(id: string, cameTrue: boolean): Promise<void> {
  await practice.wait();
  requireRevealed();
  const prediction = practice.myPredictions.find((p) => p.id === id);
  if (!prediction) throw new Error('That prediction was not found.');
  prediction.cameTrue = cameTrue;
}

/**
 * Side-by-side comparison with a friend. Only stats you both share are returned.
 * A stat either of you skipped all semester is left out, without saying who.
 */
export async function compareWith(friendId: UserId): Promise<ComparisonRow[]> {
  await practice.wait();
  if (!isAcceptedFriend(friendId)) throw new Error('You can only compare with your friends.');
  requireRevealed();
  const theirData = practice.friendRecaps[friendId];
  if (!theirData) return [];

  const rows: ComparisonRow[] = [];
  const mine = myCheckinTotals();
  for (const stat of CHECKIN_STATS) {
    const myValue = mine[stat];
    const theirValue = theirData.checkinTotals[stat];
    if (!practice.myStatShares[stat] || !theirData.statShares[stat]) continue;
    if (myValue === null || theirValue === null) continue;
    rows.push({ stat, mine: myValue, theirs: theirValue });
  }

  if (practice.myStatShares.memories_by_place && theirData.statShares.memories_by_place) {
    // Bad day notes stay out of comparisons unless the owner shared them.
    const myCounts = countByPlace(practice.myEntries.filter((e) => !e.isBadDay || e.shared));
    const placeIds = new Set([...myCounts.map((p) => p.placeId), ...theirData.placeCounts.map((p) => p.placeId)]);
    for (const placeId of placeIds) {
      rows.push({
        stat: 'memories_by_place',
        placeName: placeName(placeId),
        mine: myCounts.find((p) => p.placeId === placeId)?.count ?? 0,
        theirs: theirData.placeCounts.find((p) => p.placeId === placeId)?.count ?? 0,
      });
    }
  }
  return rows;
}

// ---------- Safety (Riya, Lily) ----------

/** Reports someone to the team. Does not tell them. */
export async function reportUser(input: ReportInput): Promise<void> {
  await practice.wait();
  if (input.userId === practice.me.userId) throw new Error('You cannot report yourself.');
  practice.reports.push({ aboutUserId: input.userId, reason: input.reason, details: input.details?.trim() });
}

/** Blocks someone. Cuts off access in both directions right away and ends any friendship. */
export async function blockUser(userId: UserId): Promise<void> {
  await practice.wait();
  if (userId === practice.me.userId) throw new Error('You cannot block yourself.');
  if (!isBlockedEitherWay(practice.me.userId, userId)) practice.blocks.push([practice.me.userId, userId]);
  for (let i = practice.friendships.length - 1; i >= 0; i -= 1) {
    const f = practice.friendships[i];
    if (
      (f.requesterId === practice.me.userId && f.addresseeId === userId) ||
      (f.requesterId === userId && f.addresseeId === practice.me.userId)
    ) {
      practice.friendships.splice(i, 1);
    }
  }
}

// ---------- Settings (Theeksha) ----------

/** People you blocked. */
export async function getBlockedPeople(): Promise<BlockedPerson[]> {
  await practice.wait();
  return practice.blocks
    .filter(([blocker]) => blocker === practice.me.userId)
    .map(([, blocked]) => ({
      userId: blocked,
      displayName: personById(blocked)?.displayName ?? 'Deleted account',
      blockedAt: new Date().toISOString(),
    }));
}

/** Unblocks someone. It does not bring back a friendship. */
export async function unblockUser(userId: UserId): Promise<void> {
  await practice.wait();
  const index = practice.blocks.findIndex(([blocker, blocked]) => blocker === practice.me.userId && blocked === userId);
  if (index === -1) throw new Error('That person is not blocked.');
  practice.blocks.splice(index, 1);
}

/** Practice data has no account to delete. */
export async function deleteAccount(): Promise<void> {
  await practice.wait();
  throw new Error('Deleting an account works once you log in with the real app.');
}

/** Practice data has no test accounts. */
export async function setTestCapsule(_view: 'locked' | 'revealed'): Promise<void> {
  await practice.wait();
  throw new Error('Only test accounts can switch capsules. Log in with a test account first.');
}
