-- Step 3 (PRD.md, "Theeksha: data and privacy"): create every table from "Data the app stores".
-- Owner: Theeksha. Only Theeksha changes the database, and only with new migration files.
--
-- Privacy starting point: every table has row-level security ON, no policies yet, and the app's
-- roles (anon and authenticated) have no access at all. So right now the app can't read or write
-- anything. Step 4 (login) and step 6 (the lock) open exactly what each person is allowed, and
-- locked entries, media, predictions and check-ins will still never be readable before reveal_at.

-- ---------- People ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 50),
  friend_code text not null unique check (friend_code ~ '^[A-Z0-9]{6}$'),
  is_test boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Semesters and capsules ----------

-- A pilot capsule is just a semester that lasts one week. The lock always depends on reveal_at.
create table public.semesters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_on date not null,               -- first day, in America/New_York
  reveal_at timestamptz not null,        -- when every capsule in this semester unlocks
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  check (reveal_at > starts_on)
);

create table public.capsules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  semester_id uuid not null references public.semesters (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, semester_id)          -- one capsule per person per semester
);

-- ---------- Places and prompts ----------

create table public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.semesters (id) on delete cascade,
  week_number int not null check (week_number >= 1),
  text text not null,
  unique (semester_id, week_number)      -- one prompt a week
);

-- ---------- Entries ----------

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('photo', 'video', 'voice', 'text')),
  text text check (char_length(text) <= 500),
  media_path text,                       -- path in the private media bucket (step 6)
  place_id uuid references public.places (id) on delete set null,
  prompt_id uuid references public.prompts (id) on delete set null,
  is_bad_day boolean not null default false,
  shared boolean not null default false, -- friends see an entry only after the owner shares it
  created_at timestamptz not null default now(),
  -- Text entries need text; photo, video and voice entries need a file.
  check (
    (type = 'text' and text is not null and char_length(trim(text)) > 0)
    or (type <> 'text' and media_path is not null)
  )
);

-- ---------- Predictions and check-ins ----------

create table public.predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  semester_id uuid not null references public.semesters (id) on delete cascade,
  question text not null,
  answer text not null,
  came_true boolean,                     -- blank until scored in the recap
  created_at timestamptz not null default now()
);

-- Each number may be blank: a skipped answer is left out, never counted as zero.
create table public.checkins (
  user_id uuid not null references public.profiles (id) on delete cascade,
  semester_id uuid not null references public.semesters (id) on delete cascade,
  week_number int not null check (week_number >= 1),
  classes_skipped int check (classes_skipped >= 0),
  nights_out int check (nights_out >= 0),
  nights_regretted int check (nights_regretted >= 0),
  all_nighters int check (all_nighters >= 0),
  doordashes int check (doordashes >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, semester_id, week_number)
);

-- ---------- Friends and sharing ----------

-- id is added so answerFriendRequest(id, accept) has something to point to.
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
-- Only one friendship per pair of people, whichever of them asked.
create unique index friendships_one_per_pair
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

-- A missing row means the default: memories_by_place shared, every check-in stat not shared.
create table public.stat_shares (
  user_id uuid not null references public.profiles (id) on delete cascade,
  semester_id uuid not null references public.semesters (id) on delete cascade,
  stat text not null check (stat in (
    'classes_skipped', 'nights_out', 'nights_regretted', 'all_nighters', 'doordashes', 'memories_by_place'
  )),
  shared boolean not null default false,
  primary key (user_id, semester_id, stat)
);

-- ---------- Safety ----------

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- A report stays if either person deletes their account (their id is cleared), so the team can still review it.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  reported_id uuid references public.profiles (id) on delete set null,
  reason text not null check (reason in ('harassment', 'inappropriate_content', 'spam', 'other')),
  details text check (char_length(details) <= 1000),
  created_at timestamptz not null default now()
);

-- ---------- Indexes for the lookups the privacy rules will need ----------

create index capsules_semester_id_idx on public.capsules (semester_id);
create index entries_user_id_idx on public.entries (user_id);
create index entries_capsule_id_idx on public.entries (capsule_id);
create index predictions_user_semester_idx on public.predictions (user_id, semester_id);
create index prompts_semester_id_idx on public.prompts (semester_id);
create index friendships_addressee_id_idx on public.friendships (addressee_id);
create index friendships_requester_id_idx on public.friendships (requester_id);
create index blocks_blocked_id_idx on public.blocks (blocked_id);

-- ---------- Row-level security on every table, and no access for the app yet ----------

alter table public.profiles    enable row level security;
alter table public.semesters   enable row level security;
alter table public.capsules    enable row level security;
alter table public.places      enable row level security;
alter table public.prompts     enable row level security;
alter table public.entries     enable row level security;
alter table public.predictions enable row level security;
alter table public.checkins    enable row level security;
alter table public.friendships enable row level security;
alter table public.stat_shares enable row level security;
alter table public.blocks      enable row level security;
alter table public.reports     enable row level security;

-- Supabase gives the app's roles access to new tables automatically. Take it all back; later
-- migrations grant only what each table needs, together with its policies.
revoke all on table
  public.profiles, public.semesters, public.capsules, public.places, public.prompts,
  public.entries, public.predictions, public.checkins, public.friendships,
  public.stat_shares, public.blocks, public.reports
from anon, authenticated;
