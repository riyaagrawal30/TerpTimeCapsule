-- Step 8 (PRD.md, "Theeksha: data and privacy"): test accounts. Owner: Theeksha.
--
-- * Four approved test emails (they sign in with a password, so no email is needed):
--     apple-review@example.com  for Apple's reviewers (25 fake entries)
--     test.big@example.com      100 entries   (Lily: big recaps)
--     test.small@example.com    3 entries     (Lily: small recaps)
--     test.empty@example.com    0 entries     (Lily: empty recaps)
-- * Two test semesters: one locked (reveals May 21) and one already revealed.
-- * When one of these accounts is created (in the dashboard, with a password), it fills itself
--   with fake data in both capsules and becomes friends with the other test accounts.
-- * "Skip to reveal" (PRD, test accounts only): a test account can switch which capsule it sees.
--   This never skips the lock: the revealed capsule belongs to a semester whose reveal_at has
--   already passed. Real accounts never see test semesters and cannot switch.

-- ---------- Which test capsule a test account sees ----------

alter table public.profiles
  add column test_view text not null default 'locked' check (test_view in ('locked', 'revealed'));

-- ---------- Test semesters and approved test emails ----------

insert into public.semesters (name, starts_on, reveal_at, is_test) values
  ('Test: locked capsule',   private.ny_today() - 7,   '2027-05-21 00:00:00 America/New_York', true),
  ('Test: revealed capsule', private.ny_today() - 120, now() - interval '1 day',               true);

insert into public.approved_test_emails (email, note) values
  ('apple-review@example.com', 'Apple reviewers: password login, locked + revealed capsule'),
  ('test.big@example.com',     'Team testing: 100 entries'),
  ('test.small@example.com',   'Team testing: 3 entries'),
  ('test.empty@example.com',   'Team testing: 0 entries')
on conflict (email) do nothing;

-- ---------- Current semester: test accounts pick their locked or revealed test capsule ----------

create or replace function private.current_semester_id(p_user uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  with me as (
    select coalesce((select is_test from public.profiles where id = p_user), false) as is_test,
           coalesce((select test_view from public.profiles where id = p_user), 'locked') as test_view
  ),
  ranked as (
    select s.id,
           (s.is_test and me.is_test) as prefer_test,
           (s.is_test and me.is_test and (now() >= s.reveal_at) = (me.test_view = 'revealed')) as matches_view,
           s.starts_on <= private.ny_today() as started,
           s.starts_on
    from public.semesters s, me
    where not s.is_test or me.is_test
  )
  select id from ranked
  order by prefer_test desc,
           matches_view desc,
           started desc,
           case when started then starts_on end desc nulls last,
           case when not started then starts_on end asc nulls last
  limit 1
$$;

-- getCurrentCapsule() now also says whether this is a test account (for the switch in Settings).
create or replace function public.get_current_capsule() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
  v_capsule uuid := private.ensure_capsule(v_uid, v_sem.id);
begin
  return jsonb_build_object(
    'capsuleId', v_capsule,
    'semesterId', v_sem.id,
    'semesterName', v_sem.name,
    'startsOn', v_sem.starts_on,
    'revealAt', v_sem.reveal_at,
    'weekNumber', private.week_number(v_sem.starts_on),
    'isRevealed', now() >= v_sem.reveal_at,
    'isTestAccount', coalesce((select is_test from public.profiles where id = v_uid), false)
  );
end;
$$;

-- setTestCapsule(view): test accounts only.
create function public.set_test_capsule(p_view text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  if p_view not in ('locked', 'revealed') then
    raise exception 'Choose locked or revealed.' using errcode = '22023';
  end if;
  update public.profiles set test_view = p_view where id = v_uid and is_test;
  if not found then
    raise exception 'Only test accounts can switch capsules.' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.set_test_capsule(text) from public, anon;
grant execute on function public.set_test_capsule(text) to authenticated;

-- ---------- Fill a new test account with fake data ----------

create function private.seed_test_account() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
  v_size int;
  v_locked public.semesters;
  v_revealed public.semesters;
  v_capsule uuid;
  i int;
  v_texts text[] := array[
    'Move-in day chaos', 'Found the quiet floor. Telling no one.', 'First snow on the mall!',
    'Survived my first midterm.', 'Late night fries with the floor', 'Game day energy',
    'My desk right now: three coffees deep', 'Walked to class in the rain, no umbrella', 'Study group turned into karaoke',
    'Saw a squirrel steal a whole bagel', 'Lab report finally submitted', 'Sunset from the parking garage',
    'Tried the new dining hall thing. Mixed feelings.', 'Club meeting ran two hours over', 'Called home today',
    'Library at 2am hits different', 'First warm day, everyone on the mall', 'Last day of classes!'
  ];
begin
  select email into v_email from auth.users where id = new.id;
  v_size := case
    when v_email like 'test.big@%' then 100
    when v_email like 'test.small@%' then 3
    when v_email like 'test.empty@%' then 0
    else 25
  end;
  select * into v_locked from public.semesters where is_test and name = 'Test: locked capsule';
  select * into v_revealed from public.semesters where is_test and name = 'Test: revealed capsule';

  -- Revealed capsule: entries, check-ins, predictions and sharing choices.
  if v_revealed.id is not null then
    v_capsule := private.ensure_capsule(new.id, v_revealed.id);
    for i in 1..v_size loop
      insert into public.entries (capsule_id, user_id, type, text, place_id, is_bad_day, shared, created_at)
      values (
        v_capsule, new.id, 'text',
        v_texts[1 + (i - 1) % array_length(v_texts, 1)],
        case when i % 3 = 0 then null
             else (select id from public.places order by name offset (i % 10) limit 1) end,
        i % 11 = 0,                          -- a few bad day notes
        i % 5 <> 0 and i % 11 <> 0,          -- most entries shared; bad day notes never
        (v_revealed.starts_on + ((i * 7) % 110)) + time '12:00'
      );
    end loop;
    if v_size > 0 then
      for i in 1..16 loop
        insert into public.checkins (user_id, semester_id, week_number, classes_skipped, nights_out,
                                     nights_regretted, all_nighters, doordashes)
        values (new.id, v_revealed.id, i,
                case when i % 4 = 0 then null else i % 3 end,
                (i * 2) % 5, i % 2, case when i % 6 = 0 then 1 else 0 end, (i * 3) % 4);
      end loop;
      insert into public.predictions (user_id, semester_id, question, answer, came_true) values
        (new.id, v_revealed.id, 'What GPA will you end with?', '3.6', null),
        (new.id, v_revealed.id, 'Which class will you hate?', 'Organic chemistry', true),
        (new.id, v_revealed.id, 'How many times will you go to Eppley?', '30', false);
      insert into public.stat_shares (user_id, semester_id, stat, shared) values
        (new.id, v_revealed.id, 'classes_skipped', true),
        (new.id, v_revealed.id, 'doordashes', true);
    end if;
  end if;

  -- Locked capsule: a few entries so the capsule looks partly full.
  if v_locked.id is not null then
    v_capsule := private.ensure_capsule(new.id, v_locked.id);
    for i in 1..least(v_size, 6) loop
      insert into public.entries (capsule_id, user_id, type, text, place_id)
      values (v_capsule, new.id, 'text', v_texts[i], (select id from public.places order by name offset i limit 1));
    end loop;
  end if;

  -- Friends with every other test account.
  insert into public.friendships (requester_id, addressee_id, status)
  select p.id, new.id, 'accepted'
  from public.profiles p
  where p.is_test and p.id <> new.id
    and not exists (
      select 1 from public.friendships f
      where least(f.requester_id, f.addressee_id) = least(p.id, new.id)
        and greatest(f.requester_id, f.addressee_id) = greatest(p.id, new.id)
    );

  return new;
end;
$$;

create trigger seed_test_account
  after insert on public.profiles
  for each row when (new.is_test)
  execute function private.seed_test_account();

revoke execute on function private.seed_test_account() from public, anon, authenticated;
