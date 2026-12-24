// Privacy tests for the database (PRD.md, Theeksha step 6, "Done when").
// Run with:  npm run test:privacy
//
// Runs every migration in supabase/migrations on a throwaway Postgres in memory (PGlite), with
// small stand-ins for Supabase's auth and storage. Then it acts as three people:
//   Alex and Blake (friends) and Casey (a stranger), and checks who can see what, before and
//   after the reveal. Nothing touches the real Supabase project.

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, '..', 'migrations');
const db = new PGlite();

let passed = 0;
let failed = 0;
function report(ok, label, detail = '') {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
}

// ---------- Stand-ins for the parts of Supabase our migrations use ----------
await db.exec(`
  create role anon; create role authenticated; create role supabase_auth_admin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;

  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated;
  grant select, insert, delete on storage.objects to authenticated;
  grant execute on function storage.foldername(text) to authenticated;

  grant usage on schema public to anon, authenticated, supabase_auth_admin;
  alter default privileges in schema public grant all on tables to anon, authenticated;
`);

for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
  try {
    await db.exec(`begin;\n${readFileSync(join(migrationsDir, file), 'utf8')}\ncommit;`);
  } catch (e) {
    console.log(`FAIL  migration ${file} did not apply: ${e.message}`);
    process.exit(1);
  }
}

// ---------- Helpers ----------
async function asAdmin(sql) {
  await db.exec('reset role');
  return (await db.query(sql)).rows;
}
async function as(userId, sql, params = []) {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId ?? '']);
  await db.exec(userId ? 'set role authenticated' : 'set role anon');
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}
async function works(label, userId, sql, params, check) {
  try {
    const rows = await as(userId, sql, params);
    const problem = check ? check(rows) : null;
    report(!problem, label, problem || '');
    return rows;
  } catch (e) {
    report(false, label, e.message);
    return null;
  }
}
async function refused(label, userId, sql, params = []) {
  try {
    const rows = await as(userId, sql, params);
    report(false, label, `was allowed: ${JSON.stringify(rows).slice(0, 120)}`);
  } catch (e) {
    report(true, label, e.message);
  }
}
const one = (rows) => Object.values(rows[0])[0];

// ---------- Setup: three UMD accounts, a semester in week 2 ----------
const [alex, blake, casey] = (
  await asAdmin(`insert into auth.users (email) values ('alex@umd.edu'), ('blake@terpmail.umd.edu'), ('casey@umd.edu') returning id`)
).map((r) => r.id);
await asAdmin(`update public.semesters set starts_on = (now() at time zone 'America/New_York')::date - 10, reveal_at = now() + interval '30 days' where name = 'Spring 2027'`);
const [{ friend_code: alexCode }] = await asAdmin(`select friend_code from public.profiles where id = '${alex}'`);
const [{ friend_code: caseyCode }] = await asAdmin(`select friend_code from public.profiles where id = '${casey}'`);

console.log('\n--- Before the reveal (capsules locked) ---');

const cap = await works('Alex gets the current capsule', alex, 'select public.get_current_capsule() r', [],
  (r) => (r[0].r.weekNumber === 2 && r[0].r.isRevealed === false ? null : JSON.stringify(r[0].r)));
void cap;

await works('Blake sends Alex a friend request with Alex\'s code', blake, 'select public.send_friend_request($1)', [alexCode]);
const requestId = (await as(alex, 'select public.get_friends() r'))[0].r.pending[0]?.id;
await works('Alex accepts it', alex, 'select public.answer_friend_request($1, true)', [requestId]);
await refused('Casey cannot accept a request meant for Alex', casey, 'select public.answer_friend_request($1, true)', [requestId]);

const textId = one(await works('Alex saves a text entry and gets back only an id', alex,
  `select public.add_entry('text', 'my secret') r`, [], (r) => (typeof r[0].r === 'string' ? null : 'no id')));
await works('Alex uploads a photo into Alex\'s own folder', alex,
  `insert into storage.objects (bucket_id, name, owner) values ('media', $1, $2)`, [`${alex}/photo1.jpg`, alex]);
const photoId = one(await works('Alex saves a photo entry', alex,
  `select public.add_entry('photo', null, $1) r`, [`${alex}/photo1.jpg`]));
const badDayId = one(await works('Alex saves a bad day voice note', alex,
  `select public.add_entry('voice', null, $1, null, null, true) r`, [`${alex}/badday.m4a`]));
await refused('Blake cannot upload into Alex\'s folder', blake,
  `insert into storage.objects (bucket_id, name, owner) values ('media', $1, $2)`, [`${alex}/sneaky.jpg`, blake]);
await refused('Blake cannot attach a file from Alex\'s folder to an entry', blake,
  `select public.add_entry('photo', null, $1)`, [`${alex}/photo1.jpg`]);

await refused('Alex cannot read the entries table directly', alex, 'select * from public.entries');
await refused('Blake cannot read the entries table directly', blake, 'select * from public.entries');
await refused('Casey cannot read the entries table directly', casey, 'select * from public.entries');
await refused('Nobody can change entries directly', alex, `update public.entries set shared = true`);
await works('Alex cannot open Alex\'s own locked photo', alex,
  `select name from storage.objects where name = $1`, [`${alex}/photo1.jpg`], (r) => (r.length === 0 ? null : 'file was visible'));
await works('Blake cannot open Alex\'s locked photo', blake,
  `select name from storage.objects where name = $1`, [`${alex}/photo1.jpg`], (r) => (r.length === 0 ? null : 'file was visible'));
await works('Alex\'s own recap is locked (no entries)', alex, 'select public.get_recap($1) r', [alex],
  (r) => (r[0].r.status === 'locked' && !r[0].r.entries ? null : JSON.stringify(r[0].r).slice(0, 120)));
await works('Blake sees Alex\'s recap as locked', blake, 'select public.get_recap($1) r', [alex],
  (r) => (r[0].r.status === 'locked' ? null : 'not locked'));
await refused('Casey cannot see Alex\'s recap at all', casey, 'select public.get_recap($1)', [alex]);
await refused('Nobody can share an entry before the reveal', alex, 'select public.set_entry_shared($1, true)', [textId]);
await refused('Nobody can score a prediction before the reveal', alex, `select public.score_prediction(gen_random_uuid(), true)`);
await refused('Nobody can compare before the reveal', alex, 'select public.compare_with($1)', [blake]);

await works('Blake saves a check-in with a skipped answer', blake, 'select public.save_checkin(2, 1, null, 0, 2, 3)');
await works('Alex saves a check-in', alex, 'select public.save_checkin(1, 0, 4, 1, 1, 5)');
await refused('Check-ins cannot be saved for a future week', alex, 'select public.save_checkin(9, 0, 0, 0, 0, 0)');
await refused('Alex cannot read check-ins directly', alex, 'select * from public.checkins');
await refused('Blake cannot read predictions directly', blake, 'select * from public.predictions');
await refused('Predictions cannot be saved outside week 1', alex,
  `select public.save_predictions('[{"question":"GPA?","answer":"4.0"}]')`);
await asAdmin(`update public.semesters set starts_on = (now() at time zone 'America/New_York')::date where name = 'Spring 2027'`);
await works('Predictions save in week 1', alex, `select public.save_predictions('[{"question":"GPA?","answer":"3.8"}]')`);
await asAdmin(`update public.semesters set starts_on = (now() at time zone 'America/New_York')::date - 10 where name = 'Spring 2027'`);

await works('Blake sees only Alex\'s fill level, never entries', blake, 'select public.get_friends() r', [],
  (r) => {
    const f = r[0].r.friends.find((x) => x.userId === alex);
    if (!f) return 'Alex missing';
    if (f.fillLevel !== 1) return `fill level ${f.fillLevel}`;
    return Object.keys(f).sort().join() === 'displayName,fillLevel,userId' ? null : `extra fields: ${Object.keys(f)}`;
  });
await works('Alex\'s own fill level is 1 (3 entries)', alex, 'select public.get_my_fill_level() r', [], (r) => (r[0].r === 1 ? null : `${r[0].r}`));
await refused('Blake cannot delete Alex\'s entry', blake, 'select public.delete_entry($1)', [textId]);
await refused('Nobody signed out can call the app functions', null, 'select public.get_current_capsule()');
await refused('Nobody signed out can read profiles', null, 'select * from public.profiles');
await refused('Signed-in people cannot read profiles directly (no friend-code fishing)', casey, 'select * from public.profiles');
await works('Signed-in people can read the campus places list', casey, 'select count(*)::int n from public.places', [],
  (r) => (r[0].n === 10 ? null : `${r[0].n} places`));

await works('Casey sends Alex a request', casey, 'select public.send_friend_request($1)', [alexCode]);
await works('Alex blocks Casey', alex, 'select public.block_user($1)', [casey]);
await refused('Casey can no longer send Alex a request (looks like a wrong code)', casey, 'select public.send_friend_request($1)', [alexCode]);
await refused('Alex cannot send Casey a request either', alex, 'select public.send_friend_request($1)', [caseyCode]);
await works('Casey\'s request is gone from Alex\'s list', alex, 'select public.get_friends() r', [],
  (r) => (r[0].r.pending.length === 0 ? null : 'still pending'));

const extraId = one(await as(alex, `select public.add_entry('text', 'undo me') r`));
await works('Alex can undo (delete) an entry while locked', alex, 'select public.delete_entry($1)', [extraId]);

console.log('\n--- After the reveal ---');
await asAdmin(`update public.semesters set reveal_at = now() - interval '1 minute' where name = 'Spring 2027'`);
await refused('No new entries after the reveal', alex, `select public.add_entry('text', 'late')`);

await works('Alex sees every one of Alex\'s entries, including unshared', alex, 'select public.get_recap($1) r', [alex],
  (r) => (r[0].r.entries.length === 3 && r[0].r.predictions.length === 1 ? null : `${r[0].r.entries.length} entries`));
await works('Blake sees none of Alex\'s entries before Alex shares', blake, 'select public.get_recap($1) r', [alex],
  (r) => (r[0].r.entries.length === 0 && r[0].r.predictions.length === 0 ? null : 'saw entries'));
await works('Blake sees no check-in stats Alex didn\'t share', blake, 'select public.get_recap($1) r', [alex],
  (r) => (Object.keys(r[0].r.checkinTotals).length === 0 ? null : JSON.stringify(r[0].r.checkinTotals)));
await works('Alex can open Alex\'s own photo now', alex,
  `select name from storage.objects where name = $1`, [`${alex}/photo1.jpg`], (r) => (r.length === 1 ? null : 'not visible'));
await works('Blake still cannot open Alex\'s unshared photo', blake,
  `select name from storage.objects where name = $1`, [`${alex}/photo1.jpg`], (r) => (r.length === 0 ? null : 'visible'));

await works('Alex shares the photo', alex, 'select public.set_entry_shared($1, true)', [photoId]);
await works('Blake now sees exactly that one entry', blake, 'select public.get_recap($1) r', [alex],
  (r) => (r[0].r.entries.length === 1 && r[0].r.entries[0].id === photoId ? null : JSON.stringify(r[0].r.entries).slice(0, 120)));
await works('Blake can open the shared photo', blake,
  `select name from storage.objects where name = $1`, [`${alex}/photo1.jpg`], (r) => (r.length === 1 ? null : 'not visible'));
await works('Blake still cannot see the bad day note', blake, 'select public.get_recap($1) r', [alex],
  (r) => (r[0].r.entries.every((e) => e.id !== badDayId) ? null : 'bad day note visible'));
await refused('Casey (blocked, not a friend) still cannot see Alex\'s recap', casey, 'select public.get_recap($1)', [alex]);
await works('Casey cannot open the shared photo', casey,
  `select name from storage.objects where name = $1`, [`${alex}/photo1.jpg`], (r) => (r.length === 0 ? null : 'visible'));

await works('Comparison is empty until both share a stat', alex, 'select public.compare_with($1) r', [blake],
  (r) => (r[0].r.every((row) => row.stat === 'memories_by_place') ? null : JSON.stringify(r[0].r)));
await works('Alex shares classes skipped', alex, `select public.set_stat_shared('classes_skipped', true)`);
await works('Still hidden: Blake hasn\'t shared it', alex, 'select public.compare_with($1) r', [blake],
  (r) => (r[0].r.some((row) => row.stat === 'classes_skipped') ? 'shown too early' : null));
await works('Blake shares classes skipped', blake, `select public.set_stat_shared('classes_skipped', true)`);
await works('Now both see classes skipped side by side', blake, 'select public.compare_with($1) r', [alex],
  (r) => (r[0].r.some((row) => row.stat === 'classes_skipped' && row.mine === 1 && row.theirs === 0) ? null : JSON.stringify(r[0].r)));
await works('Alex shares nights out but Blake skipped it all semester: left out', alex, `select public.set_stat_shared('nights_out', true)`);
await as(blake, `select public.set_stat_shared('nights_out', true)`);
await works('  (nights out stays out of the comparison)', alex, 'select public.compare_with($1) r', [blake],
  (r) => (r[0].r.some((row) => row.stat === 'nights_out') ? 'shown' : null));
await works('Alex scores a prediction after the reveal', alex,
  'select public.score_prediction($1, true)', [(await as(alex, 'select public.get_recap($1) r', [alex]))[0].r.predictions[0].id]);
await refused('Blake cannot score Alex\'s prediction', blake,
  'select public.score_prediction($1, false)', [(await as(alex, 'select public.get_recap($1) r', [alex]))[0].r.predictions[0].id]);

await works('Blake blocks Alex', blake, 'select public.block_user($1)', [alex]);
await refused('Alex instantly loses access to Blake\'s recap', alex, 'select public.get_recap($1)', [blake]);
await refused('Blake instantly loses access to Alex\'s recap', blake, 'select public.get_recap($1)', [alex]);
await works('Blake can no longer open Alex\'s shared photo', blake,
  `select name from storage.objects where name = $1`, [`${alex}/photo1.jpg`], (r) => (r.length === 0 ? null : 'visible'));
await refused('Comparison is cut off too', alex, 'select public.compare_with($1)', [blake]);

await works('Reports can be filed', alex, `select public.report_user($1, 'harassment', 'test')`, [casey]);
await refused('Nobody can read reports', alex, 'select * from public.reports');

console.log('\n--- Blocked people (settings) ---');
await works('Alex sees Casey in Alex\'s blocked list', alex, 'select public.get_blocked_people() r', [],
  (r) => (r[0].r.length === 1 && r[0].r[0].userId === casey ? null : JSON.stringify(r[0].r)));
await works('Casey\'s list does not show that Alex blocked them', casey, 'select public.get_blocked_people() r', [],
  (r) => (r[0].r.length === 0 ? null : 'Casey can see who blocked them'));
await refused('Casey cannot unblock themselves', casey, 'select public.unblock_user($1)', [casey]);
await works('Alex unblocks Casey', alex, 'select public.unblock_user($1)', [casey]);
await works('Unblocking does not make them friends again', alex, 'select public.get_friends() r', [],
  (r) => (r[0].r.friends.some((f) => f.userId === casey) ? 'friendship came back' : null));
await works('Casey can send a new request after the unblock', casey, 'select public.send_friend_request($1)', [alexCode]);
await refused('Nobody signed out can see blocked lists', null, 'select public.get_blocked_people()');

console.log('\n--- Deleting an account ---');
await asAdmin(`delete from auth.users where id = '${alex}'`);
console.log('Deleting Alex\'s account:');
const leftovers = await asAdmin(`
  select (select count(*) from public.entries where user_id = '${alex}')::int entries,
         (select count(*) from public.checkins where user_id = '${alex}')::int checkins,
         (select count(*) from public.predictions where user_id = '${alex}')::int predictions,
         (select count(*) from public.friendships where '${alex}' in (requester_id, addressee_id))::int friendships,
         (select count(*) from public.blocks where '${alex}' in (blocker_id, blocked_id))::int blocks,
         (select count(*) from public.profiles where id = '${alex}')::int profiles`);
report(Object.values(leftovers[0]).every((n) => n === 0), '  (no entries, check-ins, predictions, friendships, blocks or profile left)', JSON.stringify(leftovers[0]));
const keptReports = await asAdmin(`select count(*)::int n from public.reports where reporter_id is null`);
report(keptReports[0].n === 1, '  (Alex\'s report stays for the team, without Alex\'s id)');

console.log('\n--- Test accounts (step 8) ---');
const [reviewer, big, small, empty] = (
  await asAdmin(`insert into auth.users (email) values ('apple-review@example.com'), ('test.big@example.com'),
                 ('test.small@example.com'), ('test.empty@example.com') returning id`)
).map((r) => r.id);
await works('Apple reviewer starts in the locked test capsule', reviewer, 'select public.get_current_capsule() r', [],
  (r) => (r[0].r.semesterName === 'Test: locked capsule' && r[0].r.isRevealed === false && r[0].r.isTestAccount ? null : JSON.stringify(r[0].r)));
await works('Its locked capsule is partly full, with entries still unreadable', reviewer, 'select public.get_recap($1) r', [reviewer],
  (r) => (r[0].r.status === 'locked' ? null : 'not locked'));
await works('Its fill level shows the 6 locked entries', reviewer, 'select public.get_my_fill_level() r', [],
  (r) => (r[0].r === 2 ? null : `${r[0].r}`));
await works('Reviewer switches to the revealed capsule', reviewer, `select public.set_test_capsule('revealed')`);
await works('  and sees a revealed recap with 25 entries and predictions', reviewer, 'select public.get_recap($1) r', [reviewer],
  (r) => (r[0].r.status === 'revealed' && r[0].r.entries.length === 25 && r[0].r.predictions.length === 3 ? null : JSON.stringify(r[0].r).slice(0, 120)));
await works('Test accounts are friends with each other', reviewer, 'select public.get_friends() r', [],
  (r) => (r[0].r.friends.length === 3 ? null : `${r[0].r.friends.length} friends`));
await as(big, `select public.set_test_capsule('revealed')`);
await as(small, `select public.set_test_capsule('revealed')`);
await as(empty, `select public.set_test_capsule('revealed')`);
await works('The 100-entry account has 100 entries', big, 'select public.get_recap($1) r', [big],
  (r) => (r[0].r.entries.length === 100 ? null : `${r[0].r.entries.length}`));
await works('The small account has 3 entries', small, 'select public.get_recap($1) r', [small],
  (r) => (r[0].r.entries.length === 3 ? null : `${r[0].r.entries.length}`));
await works('The empty account has 0 entries', empty, 'select public.get_recap($1) r', [empty],
  (r) => (r[0].r.entries.length === 0 ? null : `${r[0].r.entries.length}`));
await works('A friend sees only shared entries, never bad day notes', reviewer, 'select public.get_recap($1) r', [big],
  (r) => {
    const e = r[0].r.entries;
    if (e.length === 0 || e.length >= 100) return `${e.length} entries`;
    return e.every((x) => x.shared && !x.isBadDay) ? null : 'saw unshared or bad day entries';
  });
await works('Comparisons work between test accounts', reviewer, 'select public.compare_with($1) r', [big],
  (r) => (r[0].r.some((row) => row.stat === 'classes_skipped') ? null : JSON.stringify(r[0].r).slice(0, 120)));
await refused('A real account cannot switch capsules', blake, `select public.set_test_capsule('revealed')`);
await works('A real account never lands in a test semester', blake, 'select public.get_current_capsule() r', [],
  (r) => (r[0].r.semesterName === 'Spring 2027' && r[0].r.isTestAccount === false ? null : r[0].r.semesterName));
await refused('Test accounts cannot see real people\'s recaps', reviewer, 'select public.get_recap($1)', [blake]);
await works('Switching back to locked locks it again', reviewer, `select public.set_test_capsule('locked')`);
await works('  (recap is locked)', reviewer, 'select public.get_recap($1) r', [reviewer],
  (r) => (r[0].r.status === 'locked' ? null : 'not locked'));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
