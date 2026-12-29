// REAL versions of the shared functions, backed by Supabase. Owner: Theeksha.
// Each one calls a server function from supabase/migrations/..._lock_and_sharing.sql, where all
// the privacy rules are enforced. index.ts uses these on phones with login settings (.env.local).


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
  RecapEntry,
  ReportInput,
  StatKey,
  UserId,
} from '@/lib/types';
import { readMedia } from './media-bytes';
import { getSupabase } from './supabase';

const MEDIA_BUCKET = 'media';
/** Links to photos, videos and voice notes stop working after this many seconds. */
const MEDIA_LINK_SECONDS = 300;

// Error codes our server functions use for messages that are written for people.
const FRIENDLY_CODES = new Set(['P0001', 'P0002', '22023', '23505', '28000', '42501']);

type DbError = { message?: string; code?: string; name?: string };

/** Turns a server error into a message that is safe and clear to show people. */
function friendly(error: DbError): Error {
  const message = error.message ?? '';
  if (__DEV__) console.warn('[api]', error.code, message);
  if (/network request failed|failed to fetch/i.test(message) || error.name === 'TypeError') {
    return new Error("Can't reach the server. Check your connection and try again.");
  }
  if (error.code && FRIENDLY_CODES.has(error.code) && !/^permission denied/i.test(message)) {
    return new Error(message);
  }
  if (/permission denied|row-level security/i.test(message)) {
    return new Error("You don't have access to that.");
  }
  return new Error('Something went wrong. Please try again.');
}

/** Calls a server function and returns its result, or throws a friendly error. */
async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await getSupabase().rpc(fn, args);
  if (error) throw friendly(error);
  return data as T;
}

async function myUserId(): Promise<string> {
  const { data } = await getSupabase().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Please sign in first.');
  return id;
}

// ---------- Capsule ----------

export function getCurrentCapsule(): Promise<CurrentCapsule> {
  return call<CurrentCapsule>('get_current_capsule');
}

export async function getMyFillLevel(): Promise<FillLevel> {
  return (await call<number>('get_my_fill_level')) as FillLevel;
}

// ---------- Entries ----------

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp',
  mp4: 'video/mp4', mov: 'video/quicktime', m4v: 'video/x-m4v',
  m4a: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg', wav: 'audio/wav', caf: 'audio/x-caf',
};
const DEFAULT_MIME: Record<string, string> = { photo: 'image/jpeg', video: 'video/mp4', voice: 'audio/mp4' };

function fileInfo(uri: string, type: string, detectedMime: string | null): { extension: string; mimeType: string } {
  // In the browser the file has no name, but the browser says what type it is.
  const detected = detectedMime?.split(';')[0].trim().toLowerCase();
  if (detected && /^(image|video|audio)\/[a-z0-9.+-]+$/.test(detected)) {
    const known = Object.keys(MIME_BY_EXTENSION).find((ext) => MIME_BY_EXTENSION[ext] === detected);
    return { extension: known ?? detected.split('/')[1].replace(/[^a-z0-9]/g, ''), mimeType: detected };
  }
  const extension = (uri.split('?')[0].split('.').pop() ?? '').toLowerCase();
  const mimeType = MIME_BY_EXTENSION[extension] ?? DEFAULT_MIME[type] ?? 'application/octet-stream';
  return { extension: MIME_BY_EXTENSION[extension] ? extension : 'bin', mimeType };
}

/** Uploads the file (if any) into your private folder, then saves the entry. Returns only its id. */
export async function addEntry(entry: NewEntry): Promise<string> {
  const supabase = getSupabase();
  let mediaPath: string | null = null;

  if (entry.type === 'text') {
    const text = entry.text?.trim() ?? '';
    if (!text) throw new Error('Write something first.');
    if (text.length > 500) throw new Error('Text entries can be up to 500 characters.');
  } else {
    if (!entry.mediaUri) throw new Error('Nothing was recorded. Try again.');
    let media: Awaited<ReturnType<typeof readMedia>>;
    try {
      media = await readMedia(entry.mediaUri);
    } catch {
      throw new Error("Couldn't read that file. Try again.");
    }
    const { bytes } = media;
    const { extension, mimeType } = fileInfo(entry.mediaUri, entry.type, media.mimeType);
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
    mediaPath = `${await myUserId()}/${name}`;
    const { error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(mediaPath, bytes, { contentType: mimeType, upsert: false });
    if (error) {
      if (__DEV__) console.warn('[api] upload', error.message);
      throw new Error(/size|large/i.test(error.message) ? 'That file is too big.' : "Couldn't upload. Try again.");
    }
  }

  try {
    return await call<string>('add_entry', {
      p_type: entry.type,
      p_text: entry.text?.trim() || null,
      p_media_path: mediaPath,
      p_place_id: entry.placeId ?? null,
      p_prompt_id: entry.promptId ?? null,
      p_is_bad_day: entry.isBadDay ?? false,
    });
  } catch (e) {
    // The entry wasn't saved. The uploaded file stays in your private folder, but nobody can
    // ever open it (it has no entry), and deleting your account removes it.
    throw e;
  }
}

/**
 * Calls one of our server functions (supabase/functions). Their error messages are written for
 * people, so we show them as they are.
 */
async function invoke(name: string, body: Record<string, unknown> = {}): Promise<void> {
  const { error } = await getSupabase().functions.invoke(name, { body });
  if (!error) return;
  let message = '';
  try {
    const context = (error as { context?: Response }).context;
    message = context ? ((await context.json()) as { error?: string }).error ?? '' : '';
  } catch {
    // The response wasn't JSON; fall through to a general message.
  }
  if (__DEV__) console.warn(`[api] ${name}`, error.message, message);
  if (message) throw new Error(message);
  if (/fetch|network/i.test(error.message)) {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  throw new Error('Something went wrong. Please try again.');
}

/** Deletes one of your entries and its file, without ever showing the entry. */
export async function deleteEntry(id: string): Promise<void> {
  // The server checks it's yours, deletes it, and removes the file with admin rights
  // (a locked file can't be deleted from the app directly).
  await invoke('delete-entry', { id });
}

export async function getPlaces(): Promise<Place[]> {
  const { data, error } = await getSupabase().from('places').select('id, name').order('name');
  if (error) throw friendly(error);
  return data ?? [];
}

export async function savePredictions(answers: PredictionAnswer[]): Promise<void> {
  const filled = answers.filter((a) => a.answer.trim() !== '');
  if (filled.length === 0) throw new Error('Answer at least one question.');
  await call('save_predictions', { p_answers: filled });
}

// ---------- Prompts and check-ins ----------

export function getPrompts(): Promise<Prompt[]> {
  return call<Prompt[]>('get_prompts');
}

export async function saveCheckin(week: number, numbers: CheckinNumbers): Promise<void> {
  for (const value of Object.values(numbers)) {
    if (value !== null && (!Number.isInteger(value) || value < 0)) {
      throw new Error('Check-in numbers must be whole numbers, 0 or more.');
    }
  }
  await call('save_checkin', {
    p_week: week,
    p_classes_skipped: numbers.classes_skipped,
    p_nights_out: numbers.nights_out,
    p_nights_regretted: numbers.nights_regretted,
    p_all_nighters: numbers.all_nighters,
    p_doordashes: numbers.doordashes,
  });
}

// ---------- Friends ----------

export function getMyFriendCode(): Promise<string> {
  return call<string>('get_my_friend_code');
}

export async function sendFriendRequest(code: string): Promise<void> {
  await call('send_friend_request', { p_code: code });
}

export async function answerFriendRequest(id: string, accept: boolean): Promise<void> {
  await call('answer_friend_request', { p_id: id, p_accept: accept });
}

export function getFriends(): Promise<FriendsList> {
  return call<FriendsList>('get_friends');
}

// ---------- Recap and sharing ----------

type ServerRecapEntry = Omit<RecapEntry, 'mediaUrl'> & { mediaPath: string | null };
type ServerRecap =
  | { status: 'locked'; revealAt: string }
  | (Omit<Extract<Recap, { status: 'revealed' }>, 'entries'> & { status: 'revealed'; entries: ServerRecapEntry[] });

export async function getRecap(userId: UserId | 'me'): Promise<Recap> {
  const target = userId === 'me' ? await myUserId() : userId;
  const recap = await call<ServerRecap>('get_recap', { p_user: target });
  if (recap.status === 'locked') return recap;

  // Turn file paths into short-lived links. The storage rules only allow this for entries the
  // server just returned, so nobody can make links for anything else.
  const paths = recap.entries.map((e) => e.mediaPath).filter((p): p is string => Boolean(p));
  const links = new Map<string, string>();
  if (paths.length > 0) {
    const { data, error } = await getSupabase().storage.from(MEDIA_BUCKET).createSignedUrls(paths, MEDIA_LINK_SECONDS);
    if (error && __DEV__) console.warn('[api] links', error.message);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) links.set(item.path, item.signedUrl);
    }
  }

  return {
    ...recap,
    entries: recap.entries.map(({ mediaPath, ...rest }) => ({
      ...rest,
      mediaUrl: mediaPath ? (links.get(mediaPath) ?? null) : null,
    })),
  };
}

export async function setShared(entryId: string, shared: boolean): Promise<void> {
  await call('set_entry_shared', { p_id: entryId, p_shared: shared });
}

export async function setStatShared(stat: StatKey, shared: boolean): Promise<void> {
  await call('set_stat_shared', { p_stat: stat, p_shared: shared });
}

export async function scorePrediction(id: string, cameTrue: boolean): Promise<void> {
  await call('score_prediction', { p_id: id, p_came_true: cameTrue });
}

export function compareWith(friendId: UserId): Promise<ComparisonRow[]> {
  return call<ComparisonRow[]>('compare_with', { p_friend: friendId });
}

// ---------- Safety ----------

export async function reportUser(input: ReportInput): Promise<void> {
  await call('report_user', { p_user: input.userId, p_reason: input.reason, p_details: input.details ?? null });
}

export async function blockUser(userId: UserId): Promise<void> {
  await call('block_user', { p_user: userId });
}

// ---------- Settings ----------

export function getBlockedPeople(): Promise<BlockedPerson[]> {
  return call<BlockedPerson[]>('get_blocked_people');
}

export async function unblockUser(userId: UserId): Promise<void> {
  await call('unblock_user', { p_user: userId });
}

/** Deletes your account, everything in it and all your media, then signs out on this phone. */
export async function deleteAccount(): Promise<void> {
  await invoke('delete-account');
  // The account no longer exists, so just forget the login on this phone.
  await getSupabase().auth.signOut({ scope: 'local' });
}

/** Test accounts only: show the locked or the already-revealed test capsule. */
export async function setTestCapsule(view: 'locked' | 'revealed'): Promise<void> {
  await call('set_test_capsule', { p_view: view });
}
