create table public.quit_streaks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  started_at timestamptz not null check (isfinite(started_at)),
  start_local_date date not null check (isfinite(start_local_date)),
  recorded_timezone text not null check (private.is_timezone(recorded_timezone)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  check (start_local_date = (started_at at time zone recorded_timezone)::date)
);
create function private.reject_future_start() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.started_at > statement_timestamp() then
    raise exception 'Streak start cannot be in the future' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.reject_future_start() from public, anon, authenticated, service_role;
create trigger reject_future_start before insert or update of started_at on public.quit_streaks
  for each row execute function private.reject_future_start();
create trigger touch_updated_at before update on public.quit_streaks
  for each row execute function private.touch_updated_at();

create table public.streak_settings_history (
  id uuid primary key default gen_random_uuid(),
  streak_id uuid not null,
  user_id uuid not null,
  effective_from date not null check (isfinite(effective_from)),
  effective_until date check (isfinite(effective_until)),
  active boolean not null default true,
  mode text not null check (mode in ('automatic','manual')),
  created_at timestamptz not null default now(),
  foreign key (streak_id, user_id) references public.quit_streaks(id, user_id) on delete cascade,
  unique (id, streak_id, user_id),
  check (effective_until is null or effective_until > effective_from),
  exclude using gist (streak_id extensions.gist_uuid_ops with =,
    daterange(effective_from, effective_until, '[)') with &&)
);
create table public.streak_events (
  id uuid primary key default gen_random_uuid(),
  streak_id uuid not null,
  user_id uuid not null,
  settings_version_id uuid not null,
  event_type text not null check (event_type in ('started','checkin','correction','reset','mode-change','archive','restore')),
  occurred_at timestamptz not null check (isfinite(occurred_at)),
  local_date date not null check (isfinite(local_date)),
  recorded_timezone text not null check (private.is_timezone(recorded_timezone)),
  note text check (length(note) <= 4000),
  request_id uuid not null,
  created_at timestamptz not null default now(),
  foreign key (streak_id, user_id) references public.quit_streaks(id, user_id) on delete cascade,
  foreign key (settings_version_id, streak_id, user_id)
    references public.streak_settings_history(id, streak_id, user_id),
  unique (id, streak_id, user_id),
  unique (id, streak_id, user_id, local_date, settings_version_id),
  unique (user_id, request_id)
);
-- Events retain their own date/zone: correction dates need not equal the write date.
create table public.streak_checkins (
  streak_id uuid not null,
  user_id uuid not null,
  local_date date not null check (isfinite(local_date)),
  settings_version_id uuid not null,
  last_event_id uuid not null,
  state text not null check (state in ('confirmed','reset','withdrawn')),
  recorded_timezone text not null check (private.is_timezone(recorded_timezone)),
  version bigint not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  primary key (streak_id, local_date),
  foreign key (streak_id, user_id) references public.quit_streaks(id, user_id) on delete cascade,
  foreign key (settings_version_id, streak_id, user_id)
    references public.streak_settings_history(id, streak_id, user_id),
  foreign key (last_event_id, streak_id, user_id, local_date, settings_version_id)
    references public.streak_events(id, streak_id, user_id, local_date, settings_version_id)
);
create trigger touch_updated_at before update on public.streak_checkins
  for each row execute function private.touch_updated_at();
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  habit_id uuid,
  streak_id uuid,
  milestone integer not null check (milestone > 0),
  achieved_date date not null check (isfinite(achieved_date)),
  created_at timestamptz not null default now(),
  check (num_nonnulls(habit_id, streak_id) = 1),
  foreign key (habit_id, user_id) references public.habits(id, user_id) on delete cascade,
  foreign key (streak_id, user_id) references public.quit_streaks(id, user_id) on delete cascade
);
create unique index achievement_habit_milestone on public.achievements(habit_id, milestone) where habit_id is not null;
create unique index achievement_streak_milestone on public.achievements(streak_id, milestone) where streak_id is not null;
create index quit_streaks_owner on public.quit_streaks(user_id);
create index streak_settings_owner on public.streak_settings_history(user_id, streak_id, effective_from);
create index streak_events_owner_date on public.streak_events(user_id, local_date);
create index streak_events_parent_date on public.streak_events(streak_id, local_date);
create index streak_checkins_owner_date on public.streak_checkins(user_id, local_date);
create index achievements_owner_date on public.achievements(user_id, achieved_date);

do $$ declare relation text; begin
  foreach relation in array array['quit_streaks','streak_settings_history','streak_events','streak_checkins','achievements'] loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', relation);
    execute format('grant select on public.%I to authenticated', relation);
    execute format('create policy own_read on public.%I for select to authenticated using
      (user_id = (select private.current_profile_id()))', relation);
  end loop;
end $$;
