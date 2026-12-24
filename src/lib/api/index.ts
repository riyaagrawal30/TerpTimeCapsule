// The shared functions. Owner: Theeksha.
// Every screen gets and saves data only through these: import { getCurrentCapsule } from '@/lib/api';
// Screens never talk to Supabase directly (PRD.md, Rules for the AI).
//
// Each function has two versions with the same name, inputs and outputs:
//   * REAL (real-api.ts): the Supabase database, with every privacy rule enforced on the server.
//     Used on phones that have the login settings in .env.local.
//   * PRACTICE (practice-api.ts): fake data, so anyone can build without logging in.
//     Used everywhere else.
// Your screens don't need to care which one is running.
//
// Every function is async and can throw an Error. Its message is written to show to the user.
// Wrap calls in try/catch and show your error state.

import type {
  BlockedPerson,
  CheckinNumbers,
  ComparisonRow,
  CurrentCapsule,
  FillLevel,
  FriendsList,
  NewEntry,
  Place,
  PredictionAnswer,
  Prompt,
  Recap,
  ReportInput,
  StatKey,
  UserId,
} from '@/lib/types';
import * as practice from './practice-api';
import * as real from './real-api';
import { isSupabaseConfigured } from './supabase';

export { fillLevelFromCount } from './practice-data';

// Login: sendLoginCode, verifyLoginCode, signInWithPassword (test accounts), signOut, useSession, isUmdEmail.
export { isUmdEmail, sendLoginCode, signInWithPassword, signOut, useSession, verifyLoginCode } from './auth';
export type { SessionState } from './auth';

/** Which version this phone uses: real data when login is set up, practice data otherwise. */
const api = isSupabaseConfigured() ? real : practice;

// ---------- Capsule (everyone) ----------

/** Semester, week number, reveal time and whether it is revealed. */
export const getCurrentCapsule = (): Promise<CurrentCapsule> => api.getCurrentCapsule();

/** How full your capsule is, from 0 to 5. (Lily) */
export const getMyFillLevel = (): Promise<FillLevel> => api.getMyFillLevel();

// ---------- Entries (Mihika) ----------

/**
 * Uploads the media (if any) and saves an entry. Returns only the new entry's id, never the
 * entry itself, because entries can't be read before the reveal. Keep the id for Undo.
 */
export const addEntry = (entry: NewEntry): Promise<string> => api.addEntry(entry);

/** Deletes one of your entries and its file. Works while locked, without showing the entry. */
export const deleteEntry = (id: string): Promise<void> => api.deleteEntry(id);

/** Campus places to choose from. */
export const getPlaces = (): Promise<Place[]> => api.getPlaces();

/** Saves your week 1 guesses, replacing any you saved before. Only allowed in week 1. */
export const savePredictions = (answers: PredictionAnswer[]): Promise<void> => api.savePredictions(answers);

// ---------- Prompts and check-ins (Riya) ----------

/** The prompt for every week of the semester, in week order. */
export const getPrompts = (): Promise<Prompt[]> => api.getPrompts();

/** Saves one week's five numbers, replacing that week's earlier answers. Skipped = null, never 0. */
export const saveCheckin = (week: number, numbers: CheckinNumbers): Promise<void> => api.saveCheckin(week, numbers);

// ---------- Friends (Riya, Lily) ----------

/** Your short friend code, for invites. */
export const getMyFriendCode = (): Promise<string> => api.getMyFriendCode();

/** Sends a friend request to the owner of this code. They confirm it. */
export const sendFriendRequest = (code: string): Promise<void> => api.sendFriendRequest(code);

/** Accepts or declines a request someone sent you. Use the id from getFriends().pending. */
export const answerFriendRequest = (id: string, accept: boolean): Promise<void> => api.answerFriendRequest(id, accept);

/** Your friends with how full their capsules are (0–5), plus pending requests. */
export const getFriends = (): Promise<FriendsList> => api.getFriends();

// ---------- Recap and sharing (Lily) ----------

/**
 * Entries and stats for a recap: your own ('me') or an accepted friend's.
 * Before the reveal it returns { status: 'locked' } and no entries at all.
 * A friend's recap holds only what they chose to share. Media links expire after a few minutes,
 * so call this again rather than saving links.
 */
export const getRecap = (userId: UserId | 'me'): Promise<Recap> => api.getRecap(userId);

/**
 * Chooses whether friends see one of your entries. Only after the reveal.
 * Bad day notes need their own choice: a "share all" button must skip entries with isBadDay.
 */
export const setShared = (entryId: string, shared: boolean): Promise<void> => api.setShared(entryId, shared);

/** Chooses whether friends see one of your stats in comparisons. */
export const setStatShared = (stat: StatKey, shared: boolean): Promise<void> => api.setStatShared(stat, shared);

/** Marks one of your predictions right or wrong. Only after the reveal. */
export const scorePrediction = (id: string, cameTrue: boolean): Promise<void> => api.scorePrediction(id, cameTrue);

/** Side-by-side comparison with a friend. Only stats you both share are returned. */
export const compareWith = (friendId: UserId): Promise<ComparisonRow[]> => api.compareWith(friendId);

// ---------- Safety (Riya, Lily) ----------

/** Reports someone to the team. Does not tell them. */
export const reportUser = (input: ReportInput): Promise<void> => api.reportUser(input);

/** Blocks someone. Cuts off access in both directions right away and ends any friendship. */
export const blockUser = (userId: UserId): Promise<void> => api.blockUser(userId);

// ---------- Settings (Theeksha) ----------

/** People you blocked, newest first. */
export const getBlockedPeople = (): Promise<BlockedPerson[]> => api.getBlockedPeople();

/** Unblocks someone. It does not bring back a friendship; they would send a new request. */
export const unblockUser = (userId: UserId): Promise<void> => api.unblockUser(userId);

/** Permanently deletes your account, everything in it and all your media, then signs you out. */
export const deleteAccount = (): Promise<void> => api.deleteAccount();

/**
 * Test accounts only ("skip to reveal"): switch between the locked capsule and one whose reveal
 * date has already passed. Reload screens afterwards to see the other capsule.
 */
export const setTestCapsule = (view: 'locked' | 'revealed'): Promise<void> => api.setTestCapsule(view);
