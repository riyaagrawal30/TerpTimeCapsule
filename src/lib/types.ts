// Shared types for the whole app. Owner: Theeksha.
// These match "Data the app stores" and "Shared functions" in PRD.md.
// If you need a change here, ask Theeksha instead of editing this file.

/** A Supabase user id (a UUID string). */
export type UserId = string;

/** How full a capsule looks, from 0 (empty) to 5 (full). See fillLevelFromCount in @/lib/api. */
export type FillLevel = 0 | 1 | 2 | 3 | 4 | 5;

// ---------- Capsule and semester ----------

export type CurrentCapsule = {
  capsuleId: string;
  semesterId: string;
  semesterName: string;
  /** First day of the semester, as YYYY-MM-DD in America/New_York. */
  startsOn: string;
  /** When everyone's capsule unlocks, as an ISO date-time string. */
  revealAt: string;
  /** 1 in the first week. 0 if the semester hasn't started yet. */
  weekNumber: number;
  /** True once revealAt has passed. Recaps, comparisons and the share card appear only then. */
  isRevealed: boolean;
  /** True for the team's test accounts, which can switch between a locked and a revealed capsule. */
  isTestAccount: boolean;
};

// ---------- Entries ----------

export type EntryType = 'photo' | 'video' | 'voice' | 'text';

/** What the Add screen sends to addEntry. */
export type NewEntry = {
  type: EntryType;
  /** The text of a text entry (up to 500 characters), or an optional caption. */
  text?: string;
  /** Local file address on the phone (for example from the camera). Required for photo, video and voice. */
  mediaUri?: string;
  placeId?: string;
  promptId?: string;
  /** True for notes recorded with the bad day button. */
  isBadDay?: boolean;
};

/** An entry as it appears in a recap. Only returned after the reveal. */
export type RecapEntry = {
  id: string;
  type: EntryType;
  text: string | null;
  /** A link to the photo, video or voice note that expires quickly. Null for text entries. */
  mediaUrl: string | null;
  placeId: string | null;
  placeName: string | null;
  promptId: string | null;
  isBadDay: boolean;
  /** Whether friends can see this entry. Starts false. */
  shared: boolean;
  createdAt: string;
};

// ---------- Places and prompts ----------

export type Place = {
  id: string;
  name: string;
};

export type Prompt = {
  id: string;
  weekNumber: number;
  text: string;
};

// ---------- Predictions ----------

/** One week 1 guess, as the Predictions screen sends it. */
export type PredictionAnswer = {
  question: string;
  answer: string;
};

export type Prediction = {
  id: string;
  question: string;
  answer: string;
  /** Null until the owner marks it right or wrong in the recap. */
  cameTrue: boolean | null;
};

// ---------- Weekly check-in and stats ----------

/** The five numbers from the weekly check-in. */
export type CheckinStat =
  | 'classes_skipped'
  | 'nights_out'
  | 'nights_regretted'
  | 'all_nighters'
  | 'doordashes';

/** Every stat that can appear in a comparison. */
export type StatKey = CheckinStat | 'memories_by_place';

/** One week's check-in. A skipped number is null (left out), never 0. */
export type CheckinNumbers = Record<CheckinStat, number | null>;

/** Totals for a recap. A stat is null if every week of it was skipped. */
export type CheckinTotals = Record<CheckinStat, number | null>;

export type PlaceCount = {
  placeId: string;
  placeName: string;
  count: number;
};

// ---------- Friends ----------

export type Friend = {
  userId: UserId;
  displayName: string;
  fillLevel: FillLevel;
};

export type FriendRequest = {
  /** Pass this to answerFriendRequest. */
  id: string;
  /** 'incoming': someone wants to be your friend. 'outgoing': you are waiting for them to confirm. */
  direction: 'incoming' | 'outgoing';
  userId: UserId;
  displayName: string;
};

export type FriendsList = {
  friends: Friend[];
  pending: FriendRequest[];
};

// ---------- Recap and comparisons ----------

/** What getRecap returns. Before the reveal there is nothing to show, by design. */
export type Recap =
  | { status: 'locked'; revealAt: string }
  | {
      status: 'revealed';
      userId: UserId;
      displayName: string;
      /** True when this is your own recap. A friend's recap holds only what they shared. */
      isMine: boolean;
      /** Your own recap has every entry. A friend's has only entries they marked shared. */
      entries: RecapEntry[];
      /** Your own recap has every stat. In a friend's, unshared stats are left out. */
      checkinTotals: Partial<CheckinTotals>;
      /** Memories counted by place, most first. Left out of a friend's recap if they didn't share it. */
      placeCounts: PlaceCount[];
      /** Only in your own recap. Predictions are never shown to friends or compared. */
      predictions: Prediction[];
      /** Only in your own recap: which stats you share with friends. */
      statShares: Record<StatKey, boolean> | null;
    };

/**
 * One row of a side-by-side comparison. Only stats both people share appear, and a stat
 * either person skipped all semester is left out, without saying who.
 * memories_by_place has one row per campus place, with placeName set.
 */
export type ComparisonRow = {
  stat: StatKey;
  placeName?: string;
  mine: number;
  theirs: number;
};

// ---------- Safety ----------

export type ReportReason = 'harassment' | 'inappropriate_content' | 'spam' | 'other';

export type ReportInput = {
  userId: UserId;
  reason: ReportReason;
  /** Optional extra words from the person reporting. */
  details?: string;
};

/** Someone you blocked, as shown in settings. */
export type BlockedPerson = {
  userId: UserId;
  displayName: string;
  blockedAt: string;
};
