-- Step 4 (PRD.md, "Theeksha: data and privacy"): only UMD emails can join, checked on the server,
-- with an approved list for test accounts. Owner: Theeksha.
--
-- Two layers, so the rule holds even if a dashboard setting is ever turned off:
--   1. hook_before_user_created: Supabase Auth calls this before creating any account and shows
--      its friendly message. It is switched on in the dashboard (Authentication -> Hooks).
--   2. enforce_umd_email: a trigger inside the database that refuses the account anyway, and also
--      refuses changing an existing account's email to a non-UMD address.

-- ---------- Approved list for test accounts ----------

-- Add an address here (in the dashboard's Table Editor or SQL Editor) to let a non-UMD email join,
-- for example the account for Apple's reviewers. Accounts on this list are marked is_test.
create table public.approved_test_emails (
  email text primary key check (email = lower(trim(email)) and email like '%_@_%'),
  note text,                             -- who it is for, e.g. 'Apple reviewer'
  created_at timestamptz not null default now()
);

alter table public.approved_test_emails enable row level security;
revoke all on table public.approved_test_emails from anon, authenticated;

-- ---------- The one rule: who may have an account ----------

create function public.is_allowed_signup_email(p_email text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  e text := lower(trim(coalesce(p_email, '')));
begin
  return e ~ '^[^@[:space:]]+@(umd\.edu|terpmail\.umd\.edu)$'
      or exists (select 1 from public.approved_test_emails a where a.email = e);
end;
$$;

-- ---------- Layer 1: the Auth hook (friendly message) ----------

create function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  if public.is_allowed_signup_email(event -> 'user' ->> 'email') then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Only @umd.edu and @terpmail.umd.edu email addresses can join.'
    )
  );
end;
$$;

-- ---------- Layer 2: the database refuses non-UMD accounts no matter what ----------

create function public.enforce_umd_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_allowed_signup_email(new.email) then
    raise exception 'Only @umd.edu and @terpmail.umd.edu email addresses can join.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger enforce_umd_email_on_signup
  before insert on auth.users
  for each row execute function public.enforce_umd_email();

create trigger enforce_umd_email_on_change
  before update of email on auth.users
  for each row
  when (new.email is distinct from old.email)
  execute function public.enforce_umd_email();

-- ---------- Every new account gets a profile with a friend code ----------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- No 0/O or 1/I, so codes are easy to read out loud and type.
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles p where p.friend_code = code);
  end loop;

  insert into public.profiles (id, display_name, friend_code, is_test)
  values (
    new.id,
    -- Until there is a way to pick a name, friends see the start of the email address.
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)), 50),
    code,
    exists (select 1 from public.approved_test_emails a where a.email = lower(trim(new.email)))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Who may run these functions ----------

-- Nobody in the app can call them directly. Only Supabase Auth may run the hook and the check.
revoke execute on function public.is_allowed_signup_email(text) from public, anon, authenticated;
revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
revoke execute on function public.enforce_umd_email() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
grant execute on function public.is_allowed_signup_email(text) to supabase_auth_admin;
