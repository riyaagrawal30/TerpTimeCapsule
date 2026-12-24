-- Step 6 (PRD.md, "Theeksha: data and privacy"): the lock, private storage and sharing rules.
-- Owner: Theeksha.
--
-- How privacy is enforced: the app gets NO direct access to entries, predictions, check-ins,
-- friendships, shares, blocks or reports. It can only call the functions below, and each one
-- checks who is asking and whether reveal_at has passed. So:
--   * Before reveal_at nobody, including the owner, can read entries, media, predictions or check-ins.
--   * Saving never reads the row back; add_entry returns only the new id.
--   * Friends only ever see a fill level (0-5) before the reveal, never entries.
--   * Deleting goes through delete_entry, which checks ownership.
--   * After the reveal, owners see everything of theirs; accepted friends see only shared entries.
--   * Bad day notes are shared only by their own per-entry choice (there is no "share all" here).
--   * Media sits in a private bucket and is read only through short-lived signed links.
--   * Blocking cuts off access in both directions immediately.

-- =====================================================================
-- Starting data
-- =====================================================================

-- UMD Spring 2027: classes start Jan 27; finals end May 20; reveal is the proposed May 21.
insert into public.semesters (name, starts_on, reveal_at)
values ('Spring 2027', '2027-01-27', '2027-05-21 00:00:00 America/New_York');

insert into public.places (name) values
  ('McKeldin Library'), ('McKeldin Mall'), ('Stamp Student Union'), ('Eppley Recreation Center'),
  ('Hornbake Library'), ('Iribe Center'), ('South Campus Dining Hall'), ('The Diner'),
  ('Xfinity Center'), ('Route 1');

-- The example prompts from PRD.md, as placeholders. Riya writes the real weekly prompts and
-- sends them to Theeksha, who adds them in a new migration.
insert into public.prompts (semester_id, week_number, text)
select s.id, p.week_number, p.text
from public.semesters s
cross join (values
  (1, 'Show your desk right now.'),
  (2, 'Record the sound of your dining hall.'),
  (3, 'Record 10 seconds of your walk to class.'),
  (4, 'First snow on McKeldin Mall.')
) as p(week_number, text)
where s.name = 'Spring 2027';

-- =====================================================================
-- Private helpers (not reachable from the app)
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Today's date in UMD's time zone.
create function private.ny_today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/New_York')::date
$$;

-- 1 in the first week, 0 before the semester starts.
create function private.week_number(p_starts_on date) returns int
language sql stable set search_path = '' as $$
  select case when private.ny_today() < p_starts_on then 0
              else ((private.ny_today() - p_starts_on) / 7) + 1 end
$$;

create function private.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  )
$$;

-- Accepted friends, and neither has blocked the other.
create function private.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select a <> b
     and exists (
       select 1 from public.friendships f
       where f.status = 'accepted'
         and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
     )
     and not private.is_blocked(a, b)
$$;

-- Fill level counts entries: 0, 1-4, 5-9, 10-19, 20-34, then 35 or more.
create function private.fill_level(n bigint) returns int
language sql immutable set search_path = '' as $$
  select case when n <= 0 then 0 when n <= 4 then 1 when n <= 9 then 2
              when n <= 19 then 3 when n <= 34 then 4 else 5 end
$$;

-- The semester someone is in now: the latest one that has started, otherwise the next one.
-- Test semesters are only for test accounts, and test accounts prefer them.
create function private.current_semester_id(p_user uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  with me as (select coalesce((select is_test from public.profiles where id = p_user), false) as is_test),
  candidates as (
    select s.* from public.semesters s, me
    where not s.is_test or me.is_test
  ),
  ranked as (
    select c.id,
           (c.is_test and (select is_test from me)) as prefer_test,
           c.starts_on <= private.ny_today() as started,
           c.starts_on
    from candidates c
  )
  select id from ranked
  order by prefer_test desc,
           started desc,
           case when started then starts_on end desc nulls last,
           case when not started then starts_on end asc nulls last
  limit 1
$$;

-- Someone's capsule in a semester, created the first time it's needed.
create function private.ensure_capsule(p_user uuid, p_semester uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.capsules (user_id, semester_id) values (p_user, p_semester)
  on conflict (user_id, semester_id) do nothing;
  select id into v_id from public.capsules where user_id = p_user and semester_id = p_semester;
  return v_id;
end;
$$;

-- Whether a stat is shared. No row means the default: memories by place on, check-in stats off.
create function private.stat_shared(p_user uuid, p_semester uuid, p_stat text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select shared from public.stat_shares where user_id = p_user and semester_id = p_semester and stat = p_stat),
    p_stat = 'memories_by_place'
  )
$$;

-- The signed-in person, or an error if nobody is signed in.
create function private.require_user() returns uuid
language plpgsql stable set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Please sign in first.' using errcode = '28000';
  end if;
  return v_uid;
end;
$$;

-- Current semester for the signed-in person, or a clear error if none is set up.
create function private.require_semester(p_user uuid) returns public.semesters
language plpgsql stable security definer set search_path = '' as $$
declare v_sem public.semesters;
begin
  select * into v_sem from public.semesters where id = private.current_semester_id(p_user);
  if v_sem.id is null then
    raise exception 'No semester is set up yet.' using errcode = 'P0002';
  end if;
  return v_sem;
end;
$$;

-- Used by the storage rules: may the signed-in person open this media file right now?
create function private.can_read_media(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.entries e
    join public.capsules c on c.id = e.capsule_id
    join public.semesters s on s.id = c.semester_id
    where e.media_path = p_path
      and now() >= s.reveal_at
      and (e.user_id = auth.uid() or (e.shared and private.are_friends(auth.uid(), e.user_id)))
  )
$$;

-- =====================================================================
-- Non-sensitive tables the app may read directly
-- =====================================================================

grant select on table public.places to authenticated;
create policy "Signed-in people can see campus places"
  on public.places for select to authenticated using (true);

-- =====================================================================
-- The functions the app calls (one per shared function in src/lib/api)
-- =====================================================================

-- getCurrentCapsule()
create function public.get_current_capsule() returns jsonb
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
    'isRevealed', now() >= v_sem.reveal_at
  );
end;
$$;

-- addEntry(entry): saves an entry and returns only its id. Never reads it back.
create function public.add_entry(
  p_type text,
  p_text text default null,
  p_media_path text default null,
  p_place_id uuid default null,
  p_prompt_id uuid default null,
  p_is_bad_day boolean default false
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
  v_id uuid;
begin
  if now() >= v_sem.reveal_at then
    raise exception 'This capsule has already opened.' using errcode = 'P0001';
  end if;
  -- Media must be a file this person uploaded into their own folder.
  if p_media_path is not null and p_media_path not like v_uid::text || '/%' then
    raise exception 'That file is not yours.' using errcode = '42501';
  end if;
  insert into public.entries (capsule_id, user_id, type, text, media_path, place_id, prompt_id, is_bad_day)
  values (private.ensure_capsule(v_uid, v_sem.id), v_uid, p_type, nullif(trim(p_text), ''),
          p_media_path, p_place_id, p_prompt_id, coalesce(p_is_bad_day, false))
  returning id into v_id;
  return v_id;
end;
$$;

-- deleteEntry(id): deletes one of your own entries, locked or not. Returns the file path (if any)
-- so the app can remove the file; it never returns the entry's contents.
create function public.delete_entry(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_path text;
begin
  delete from public.entries where id = p_id and user_id = v_uid returning media_path into v_path;
  if not found then
    raise exception 'That entry was already deleted or is not yours.' using errcode = 'P0002';
  end if;
  return v_path;
end;
$$;

-- getPrompts(): the prompts for your current semester.
create function public.get_prompts() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', id, 'weekNumber', week_number, 'text', text) order by week_number)
    from public.prompts where semester_id = v_sem.id
  ), '[]'::jsonb);
end;
$$;

-- savePredictions(answers): week 1 only; replaces earlier guesses. answers = [{question, answer}]
create function public.save_predictions(p_answers jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
begin
  if private.week_number(v_sem.starts_on) <> 1 then
    raise exception 'Predictions can only be saved in week 1.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) not between 1 and 10 then
    raise exception 'Answer between 1 and 10 questions.' using errcode = '22023';
  end if;
  delete from public.predictions where user_id = v_uid and semester_id = v_sem.id;
  insert into public.predictions (user_id, semester_id, question, answer)
  select v_uid, v_sem.id, left(trim(a ->> 'question'), 200), left(trim(a ->> 'answer'), 200)
  from jsonb_array_elements(p_answers) a
  where coalesce(trim(a ->> 'answer'), '') <> '' and coalesce(trim(a ->> 'question'), '') <> '';
end;
$$;

-- saveCheckin(week, numbers): a skipped number is null, never 0. Replaces that week's answers.
create function public.save_checkin(
  p_week int,
  p_classes_skipped int,
  p_nights_out int,
  p_nights_regretted int,
  p_all_nighters int,
  p_doordashes int
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
begin
  if p_week < 1 or p_week > private.week_number(v_sem.starts_on) then
    raise exception 'You can only check in for this week or earlier weeks.' using errcode = '22023';
  end if;
  if now() >= v_sem.reveal_at then
    raise exception 'This capsule has already opened.' using errcode = 'P0001';
  end if;
  insert into public.checkins (user_id, semester_id, week_number, classes_skipped, nights_out,
                               nights_regretted, all_nighters, doordashes)
  values (v_uid, v_sem.id, p_week, p_classes_skipped, p_nights_out, p_nights_regretted, p_all_nighters, p_doordashes)
  on conflict (user_id, semester_id, week_number) do update set
    classes_skipped = excluded.classes_skipped, nights_out = excluded.nights_out,
    nights_regretted = excluded.nights_regretted, all_nighters = excluded.all_nighters,
    doordashes = excluded.doordashes;
end;
$$;

-- getMyFriendCode()
create function public.get_my_friend_code() returns text
language sql stable security definer set search_path = '' as $$
  select friend_code from public.profiles where id = private.require_user()
$$;

-- sendFriendRequest(code): a blocked person looks the same as a wrong code.
create function public.send_friend_request(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_other public.profiles;
  v_existing public.friendships;
begin
  select * into v_other from public.profiles where friend_code = upper(trim(p_code));
  if v_other.id = v_uid then
    raise exception 'That is your own code.' using errcode = '22023';
  end if;
  if v_other.id is null or private.is_blocked(v_uid, v_other.id) then
    raise exception 'No one has that friend code. Check it and try again.' using errcode = 'P0002';
  end if;
  select * into v_existing from public.friendships
  where least(requester_id, addressee_id) = least(v_uid, v_other.id)
    and greatest(requester_id, addressee_id) = greatest(v_uid, v_other.id);
  if v_existing.status = 'accepted' then
    raise exception 'You are already friends.' using errcode = '23505';
  elsif v_existing.id is not null then
    raise exception 'There is already a friend request between you.' using errcode = '23505';
  end if;
  insert into public.friendships (requester_id, addressee_id) values (v_uid, v_other.id);
end;
$$;

-- answerFriendRequest(id, accept): only the person who received the request can answer.
create function public.answer_friend_request(p_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  if p_accept then
    update public.friendships set status = 'accepted'
    where id = p_id and addressee_id = v_uid and status = 'pending';
  else
    delete from public.friendships where id = p_id and addressee_id = v_uid and status = 'pending';
  end if;
  if not found then
    raise exception 'That friend request is no longer waiting.' using errcode = 'P0002';
  end if;
end;
$$;

-- getFriends(): friends with fill levels (never entries), plus pending requests.
create function public.get_friends() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  return jsonb_build_object(
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object(
               'userId', p.id,
               'displayName', p.display_name,
               'fillLevel', private.fill_level((
                 select count(*) from public.entries e
                 join public.capsules c on c.id = e.capsule_id
                 where e.user_id = p.id and c.semester_id = private.current_semester_id(p.id)
               ))
             ) order by p.display_name)
      from public.friendships f
      join public.profiles p on p.id = case when f.requester_id = v_uid then f.addressee_id else f.requester_id end
      where f.status = 'accepted' and v_uid in (f.requester_id, f.addressee_id)
        and not private.is_blocked(v_uid, p.id)
    ), '[]'::jsonb),
    'pending', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', f.id,
               'direction', case when f.requester_id = v_uid then 'outgoing' else 'incoming' end,
               'userId', p.id,
               'displayName', p.display_name
             ) order by f.created_at)
      from public.friendships f
      join public.profiles p on p.id = case when f.requester_id = v_uid then f.addressee_id else f.requester_id end
      where f.status = 'pending' and v_uid in (f.requester_id, f.addressee_id)
        and not private.is_blocked(v_uid, p.id)
    ), '[]'::jsonb)
  );
end;
$$;

-- getMyFillLevel()
create function public.get_my_fill_level() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
begin
  return private.fill_level((
    select count(*) from public.entries e join public.capsules c on c.id = e.capsule_id
    where e.user_id = v_uid and c.semester_id = v_sem.id
  ));
end;
$$;

-- getRecap(userId): yours, or an accepted friend's. Locked before reveal_at: no entries at all.
-- Returns media paths; the app turns them into short-lived links, which the storage rules allow
-- only for entries this function would show.
create function public.get_recap(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
  v_mine boolean := (p_user = v_uid);
  v_name text;
  v_share_places boolean;
begin
  if not v_mine and not private.are_friends(v_uid, p_user) then
    raise exception 'You can only see recaps of your friends.' using errcode = '42501';
  end if;
  if now() < v_sem.reveal_at then
    return jsonb_build_object('status', 'locked', 'revealAt', v_sem.reveal_at);
  end if;

  select display_name into v_name from public.profiles where id = p_user;
  v_share_places := v_mine or private.stat_shared(p_user, v_sem.id, 'memories_by_place');

  return jsonb_build_object(
    'status', 'revealed',
    'userId', p_user,
    'displayName', v_name,
    'isMine', v_mine,
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', e.id, 'type', e.type, 'text', e.text, 'mediaPath', e.media_path,
               'placeId', e.place_id, 'placeName', pl.name, 'promptId', e.prompt_id,
               'isBadDay', e.is_bad_day, 'shared', e.shared, 'createdAt', e.created_at
             ) order by e.created_at)
      from public.entries e
      join public.capsules c on c.id = e.capsule_id
      left join public.places pl on pl.id = e.place_id
      where e.user_id = p_user and c.semester_id = v_sem.id and (v_mine or e.shared)
    ), '[]'::jsonb),
    'checkinTotals', (
      select coalesce(jsonb_object_agg(stat, total), '{}'::jsonb) from (
        select 'classes_skipped' as stat, sum(classes_skipped) as total from public.checkins where user_id = p_user and semester_id = v_sem.id
        union all select 'nights_out', sum(nights_out) from public.checkins where user_id = p_user and semester_id = v_sem.id
        union all select 'nights_regretted', sum(nights_regretted) from public.checkins where user_id = p_user and semester_id = v_sem.id
        union all select 'all_nighters', sum(all_nighters) from public.checkins where user_id = p_user and semester_id = v_sem.id
        union all select 'doordashes', sum(doordashes) from public.checkins where user_id = p_user and semester_id = v_sem.id
      ) t
      where v_mine or private.stat_shared(p_user, v_sem.id, t.stat)
    ),
    'placeCounts', case when not v_share_places then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('placeId', pl.id, 'placeName', pl.name, 'count', n) order by n desc, pl.name)
      from (
        select e.place_id, count(*) as n
        from public.entries e join public.capsules c on c.id = e.capsule_id
        where e.user_id = p_user and c.semester_id = v_sem.id and e.place_id is not null
          -- A friend's counts leave out bad day notes they didn't share.
          and (v_mine or not e.is_bad_day or e.shared)
        group by e.place_id
      ) x join public.places pl on pl.id = x.place_id
    ), '[]'::jsonb) end,
    -- Predictions are never shown to friends or compared.
    'predictions', case when not v_mine then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'question', question, 'answer', answer, 'cameTrue', came_true)
                       order by created_at)
      from public.predictions where user_id = v_uid and semester_id = v_sem.id
    ), '[]'::jsonb) end,
    'statShares', case when not v_mine then null else (
      select jsonb_object_agg(stat, private.stat_shared(v_uid, v_sem.id, stat))
      from unnest(array['classes_skipped','nights_out','nights_regretted','all_nighters','doordashes','memories_by_place']) stat
    ) end
  );
end;
$$;

-- setShared(entryId, shared): after the reveal, choose whether friends see one of your entries.
create function public.set_entry_shared(p_id uuid, p_shared boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  update public.entries e set shared = p_shared
  from public.capsules c, public.semesters s
  where e.id = p_id and e.user_id = v_uid and c.id = e.capsule_id and s.id = c.semester_id
    and now() >= s.reveal_at;
  if not found then
    raise exception 'You can choose what to share after the reveal.' using errcode = 'P0001';
  end if;
end;
$$;

-- setStatShared(stat, shared)
create function public.set_stat_shared(p_stat text, p_shared boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
begin
  insert into public.stat_shares (user_id, semester_id, stat, shared) values (v_uid, v_sem.id, p_stat, p_shared)
  on conflict (user_id, semester_id, stat) do update set shared = excluded.shared;
end;
$$;

-- scorePrediction(id, cameTrue): after the reveal.
create function public.score_prediction(p_id uuid, p_came_true boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  update public.predictions pr set came_true = p_came_true
  from public.semesters s
  where pr.id = p_id and pr.user_id = v_uid and s.id = pr.semester_id and now() >= s.reveal_at;
  if not found then
    raise exception 'You can score predictions after the reveal.' using errcode = 'P0001';
  end if;
end;
$$;

-- compareWith(friendId): only stats both people share; a stat either skipped all semester is left out.
create function public.compare_with(p_friend uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_user();
  v_sem public.semesters := private.require_semester(v_uid);
  v_rows jsonb := '[]'::jsonb;
  v_stat text;
  v_mine numeric;
  v_theirs numeric;
begin
  if not private.are_friends(v_uid, p_friend) then
    raise exception 'You can only compare with your friends.' using errcode = '42501';
  end if;
  if now() < v_sem.reveal_at then
    raise exception 'This opens on reveal day.' using errcode = 'P0001';
  end if;

  foreach v_stat in array array['classes_skipped','nights_out','nights_regretted','all_nighters','doordashes'] loop
    continue when not (private.stat_shared(v_uid, v_sem.id, v_stat) and private.stat_shared(p_friend, v_sem.id, v_stat));
    execute format('select sum(%I) from public.checkins where user_id = $1 and semester_id = $2', v_stat)
      into v_mine using v_uid, v_sem.id;
    execute format('select sum(%I) from public.checkins where user_id = $1 and semester_id = $2', v_stat)
      into v_theirs using p_friend, v_sem.id;
    continue when v_mine is null or v_theirs is null;
    v_rows := v_rows || jsonb_build_object('stat', v_stat, 'mine', v_mine, 'theirs', v_theirs);
  end loop;

  if private.stat_shared(v_uid, v_sem.id, 'memories_by_place')
     and private.stat_shared(p_friend, v_sem.id, 'memories_by_place') then
    v_rows := v_rows || coalesce((
      select jsonb_agg(jsonb_build_object('stat', 'memories_by_place', 'placeName', pl.name,
                                          'mine', coalesce(m.n, 0), 'theirs', coalesce(t.n, 0))
                       order by pl.name)
      from public.places pl
      left join (
        select e.place_id, count(*) n from public.entries e join public.capsules c on c.id = e.capsule_id
        where e.user_id = v_uid and c.semester_id = v_sem.id and (not e.is_bad_day or e.shared)
        group by e.place_id
      ) m on m.place_id = pl.id
      left join (
        select e.place_id, count(*) n from public.entries e join public.capsules c on c.id = e.capsule_id
        where e.user_id = p_friend and c.semester_id = v_sem.id and (not e.is_bad_day or e.shared)
        group by e.place_id
      ) t on t.place_id = pl.id
      where m.n is not null or t.n is not null
    ), '[]'::jsonb);
  end if;
  return v_rows;
end;
$$;

-- reportUser(...)
create function public.report_user(p_user uuid, p_reason text, p_details text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  if p_user = v_uid then
    raise exception 'You cannot report yourself.' using errcode = '22023';
  end if;
  insert into public.reports (reporter_id, reported_id, reason, details)
  values (v_uid, p_user, p_reason, nullif(trim(p_details), ''));
end;
$$;

-- blockUser(id): cuts off access both ways right away and ends any friendship or request.
create function public.block_user(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_user();
begin
  if p_user = v_uid then
    raise exception 'You cannot block yourself.' using errcode = '22023';
  end if;
  insert into public.blocks (blocker_id, blocked_id) values (v_uid, p_user) on conflict do nothing;
  delete from public.friendships
  where least(requester_id, addressee_id) = least(v_uid, p_user)
    and greatest(requester_id, addressee_id) = greatest(v_uid, p_user);
end;
$$;

-- =====================================================================
-- Who may run what
-- =====================================================================

-- Helpers: nobody in the app. (Functions are runnable by everyone unless revoked.)
revoke execute on all functions in schema private from public, anon, authenticated;
-- The storage rules run as the signed-in person, so they need this one helper.
grant usage on schema private to authenticated;
grant execute on function private.can_read_media(text) to authenticated;

-- App functions: signed-in people only.
do $$
declare f text;
begin
  foreach f in array array[
    'get_current_capsule()', 'add_entry(text,text,text,uuid,uuid,boolean)', 'delete_entry(uuid)',
    'get_prompts()', 'save_predictions(jsonb)', 'save_checkin(int,int,int,int,int,int)',
    'get_my_friend_code()', 'send_friend_request(text)', 'answer_friend_request(uuid,boolean)',
    'get_friends()', 'get_my_fill_level()', 'get_recap(uuid)', 'set_entry_shared(uuid,boolean)',
    'set_stat_shared(text,boolean)', 'score_prediction(uuid,boolean)', 'compare_with(uuid)',
    'report_user(uuid,text,text)', 'block_user(uuid)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;

-- =====================================================================
-- Private media storage
-- =====================================================================

-- Private bucket: nothing in it is ever public. Files up to 25 MB; photos, videos and audio only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 26214400, array['image/*', 'video/*', 'audio/*'])
on conflict (id) do nothing;

-- Upload only into your own folder: media/<your user id>/...
create policy "media: upload into your own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Open (or make a link for) a file only when its entry is visible to you: after the reveal,
-- and only your own or a friend's shared entry.
create policy "media: open only revealed entries you may see"
  on storage.objects for select to authenticated
  using (bucket_id = 'media' and private.can_read_media(name));

-- Delete your own files (used when deleting an entry or undoing a failed save).
create policy "media: delete your own files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
