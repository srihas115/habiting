-- Synthetic fixtures only. This suite is run only by scripts/test-database.mjs.
begin;
create function pg_temp.id(kind integer, owner_number integer) returns uuid
language sql immutable as $$
  select (lpad(kind::text, 8, '0') || '-0000-0000-0000-' || lpad(owner_number::text, 12, '0'))::uuid;
$$;
create function pg_temp.assert_true(value boolean, label text) returns void
language plpgsql as $$ begin
  if value is distinct from true then raise exception 'FAIL: %', label; end if;
  raise notice 'ok: %', label;
end $$;
create function pg_temp.expect_error(command text, expected_state text, label text) returns void
language plpgsql as $$ begin
  begin
    execute command;
  exception when others then
    if sqlstate = expected_state then raise notice 'ok: %', label; return; end if;
    raise exception 'FAIL: %; expected %, got %', label, expected_state, sqlstate;
  end;
  raise exception 'FAIL: %; command succeeded', label;
end $$;
create function pg_temp.login(owner_number integer, overrides jsonb default '{}') returns void
language plpgsql as $$ begin
  perform set_config('request.jwt.claims', (jsonb_build_object(
    'iss', 'https://synthetic.invalid/habiting', 'sub', 'opaque|user-' || owner_number,
    'aud', 'synthetic-habiting', 'role', 'authenticated',
    'exp', extract(epoch from statement_timestamp()) + 3600,
    'app_metadata', jsonb_build_object('test_complete_login', true)
  ) || overrides)::text, true);
end $$;

-- Exact inventory: ensure every new table enters the test matrix.
select pg_temp.assert_true((select count(*) = 17 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r'), '17 public tables');
select pg_temp.assert_true((select count(*) = 3 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='private' and c.relkind='r'), '3 private tables');
select pg_temp.assert_true(not exists(select 1 from private.auth_trust), 'no trust enabled by migration');
select pg_temp.assert_true(not exists(select 1 from public.profiles), 'no application identities seeded');
select pg_temp.assert_true(not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname in ('public','private') and c.relkind='r' and not c.relrowsecurity), 'all tables enable RLS');
select pg_temp.assert_true(not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname in ('public','private') and c.relkind='r'
    and (has_table_privilege('service_role',c.oid,'SELECT')
      or has_table_privilege('service_role',c.oid,'INSERT')
      or has_table_privilege('service_role',c.oid,'UPDATE')
      or has_table_privilege('service_role',c.oid,'DELETE'))), 'no implicit service role table access');
select pg_temp.assert_true(not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname in ('public','private') and has_function_privilege('anon',p.oid,'EXECUTE')), 'anonymous cannot execute helpers');
select pg_temp.assert_true(not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='private' and p.prosecdef and p.proconfig is distinct from array['search_path=""']), 'definer search paths fixed');

-- Every owner has a fixture in every public table; UUIDs differ from opaque subjects.
do $$ declare u integer; begin
  for u in 1..2 loop
    insert into public.profiles(id, auth_issuer, auth_subject, timezone)
      values(pg_temp.id(1,u), 'https://synthetic.invalid/habiting', 'opaque|user-'||u, 'America/Chicago');
    insert into public.user_preferences(user_id) values(pg_temp.id(1,u));
    insert into public.timezone_changes(user_id,old_zone,new_zone) values(pg_temp.id(1,u),'UTC','America/Chicago');
    insert into public.habits(id,user_id,name) values(pg_temp.id(2,u),pg_temp.id(1,u),'Synthetic habit');
    insert into public.habit_settings_history(id,habit_id,user_id,effective_from,tracking_type,daily_target)
      values(pg_temp.id(3,u),pg_temp.id(2,u),pg_temp.id(1,u),'2026-01-01','counter',3);
    insert into public.habit_progress(habit_id,user_id,local_date,settings_version_id,target_snapshot,tracking_type_snapshot,recorded_timezone,progress_count)
      values(pg_temp.id(2,u),pg_temp.id(1,u),'2026-12-18',pg_temp.id(3,u),3,'counter','America/Chicago',2);
    insert into public.mutation_receipts(user_id,request_id,operation,payload_fingerprint,result,recorded_date)
      values(pg_temp.id(1,u),pg_temp.id(5,u),'counter.delta','synthetic-fingerprint','{}','2026-12-18');
    insert into public.feedback_reports(user_id,type,title,description) values(pg_temp.id(1,u),'bug','Synthetic report','Synthetic description');
    insert into public.quit_streaks(id,user_id,name,started_at,start_local_date,recorded_timezone)
      values(pg_temp.id(6,u),pg_temp.id(1,u),'Synthetic streak','2026-01-01T12:00:00Z','2026-01-01','UTC');
    insert into public.streak_settings_history(id,streak_id,user_id,effective_from,mode)
      values(pg_temp.id(7,u),pg_temp.id(6,u),pg_temp.id(1,u),'2026-01-01','manual');
    insert into public.streak_events(id,streak_id,user_id,settings_version_id,event_type,occurred_at,local_date,recorded_timezone,request_id)
      values(pg_temp.id(8,u),pg_temp.id(6,u),pg_temp.id(1,u),pg_temp.id(7,u),'checkin','2026-12-18T12:00:00Z','2026-12-18','UTC',pg_temp.id(9,u));
    insert into public.streak_checkins(streak_id,user_id,local_date,settings_version_id,last_event_id,state,recorded_timezone)
      values(pg_temp.id(6,u),pg_temp.id(1,u),'2026-12-18',pg_temp.id(7,u),pg_temp.id(8,u),'confirmed','UTC');
    insert into public.achievements(user_id,streak_id,milestone,achieved_date)
      values(pg_temp.id(1,u),pg_temp.id(6,u),1,'2026-12-18');
    insert into public.integration_connections(id,user_id,provider,external_account_id,status,timezone)
      values(pg_temp.id(10,u),pg_temp.id(1,u),'wakatime','synthetic-'||u,'connected','UTC');
    insert into public.integration_mappings(user_id,connection_id,provider,habit_id,metric,threshold,effective_from)
      values(pg_temp.id(1,u),pg_temp.id(10,u),'wakatime',pg_temp.id(2,u),'coding.seconds',3600,'2026-01-01');
    insert into public.integration_daily_totals(connection_id,user_id,provider,metric,local_date,timezone,value,observed_at)
      values(pg_temp.id(10,u),pg_temp.id(1,u),'wakatime','coding.seconds','2026-12-18','UTC',0,'2026-12-18T12:00:00Z');
    insert into public.integration_sync_runs(connection_id,user_id,requested_date,timezone,state)
      values(pg_temp.id(10,u),pg_temp.id(1,u),'2026-12-18','UTC','queued');
    -- Empty fake envelope: no key or token is generated, stored or used.
    insert into private.integration_credentials(connection_id,user_id,envelope,generation)
      values(pg_temp.id(10,u),pg_temp.id(1,u),'{}',1);
    insert into private.integration_jobs(connection_id,user_id,generation,local_date,timezone)
      values(pg_temp.id(10,u),pg_temp.id(1,u),1,'2026-12-18','UTC');
  end loop;
end $$;

set local role authenticated;
select pg_temp.login(1);
select pg_temp.assert_true((select count(*)=0 from public.profiles), 'empty trust fails closed with matching identity');
reset role;
-- Test-only, not provider proof. This entire transaction is rolled back.
insert into private.auth_trust(issuer,audience,required_claims,enabled)
  values('https://synthetic.invalid/habiting','synthetic-habiting','{"app_metadata":{"test_complete_login":true}}',true);
select pg_temp.expect_error($q$insert into private.auth_trust values('bad','aud','{}',true)$q$,'23514','empty assurance rejected');
select pg_temp.expect_error($q$insert into private.auth_trust values('bad','aud','{"user_metadata":{"complete":true}}',true)$q$,'23514','editable assurance rejected');

-- A and B can each see exactly their own row, across every public relation.
set local role authenticated;
do $$ declare u integer; relation text; owner_column text; n integer; begin
  for u in 1..2 loop
    perform pg_temp.login(u);
    for relation in select tablename from pg_tables where schemaname='public' order by tablename loop
      owner_column := case when relation='profiles' then 'id' else 'user_id' end;
      execute format('select count(*) from public.%I',relation) into n;
      perform pg_temp.assert_true(n=1, format('user %s reads own %s',u,relation));
      execute format('select count(*) from public.%I where %I <> $1',relation,owner_column) into n using pg_temp.id(1,u);
      perform pg_temp.assert_true(n=0, format('user %s cannot read other %s',u,relation));
      perform pg_temp.expect_error(format('insert into public.%I default values',relation),'42501',relation||' raw insert denied');
      perform pg_temp.expect_error(format('delete from public.%I',relation),'42501',relation||' raw delete denied');
      perform pg_temp.expect_error(format('truncate public.%I',relation),'42501',relation||' truncate denied');
      perform pg_temp.expect_error(format('update public.%I set %I = %I',relation,owner_column,owner_column),'42501',relation||' owner rewrite denied');
    end loop;
  end loop;
end $$;
select pg_temp.login(1);
update public.profiles set display_name='Synthetic updated',theme='dark' where id=pg_temp.id(1,1);
select pg_temp.assert_true((select display_name='Synthetic updated' and theme='dark' from public.profiles), 'allowed profile fields update');
update public.user_preferences set sound=true where user_id=pg_temp.id(1,1);
select pg_temp.assert_true((select sound from public.user_preferences),'allowed preference fields update');
do $$ declare n integer; begin
  update public.profiles set display_name='forbidden' where id=pg_temp.id(1,2);
  get diagnostics n = row_count;
  perform pg_temp.assert_true(n=0,'other profile update filtered by RLS');
  update public.user_preferences set sound=true where user_id=pg_temp.id(1,2);
  get diagnostics n = row_count;
  perform pg_temp.assert_true(n=0,'other preferences update filtered by RLS');
end $$;
select pg_temp.expect_error($q$update public.profiles set auth_subject='forged'$q$,'42501','identity immutable to clients');
select pg_temp.expect_error($q$update public.profiles set timezone='UTC'$q$,'42501','zone changes require audit command');
select pg_temp.expect_error($q$update public.habit_progress set progress_count=3$q$,'42501','progress requires trusted command');
select pg_temp.expect_error($q$update public.mutation_receipts set result='{}'$q$,'42501','receipts require trusted command');

-- Fail closed on incomplete, expired, malformed, unknown and wrong-environment claims.
do $$ declare overrides jsonb; relation text; n integer; begin
  for overrides in select value from jsonb_array_elements(jsonb_build_array(
    '{"app_metadata":{}}'::jsonb, '{"app_metadata":{"test_complete_login":false}}'::jsonb,
    '{"app_metadata":{},"user_metadata":{"test_complete_login":true}}'::jsonb,
    '{"iss":"https://other.invalid"}'::jsonb, '{"aud":"wrong"}'::jsonb,
    '{"aud":{"synthetic-habiting":true}}'::jsonb, '{"sub":"unknown"}'::jsonb,
    '{"sub":null}'::jsonb, '{"exp":0}'::jsonb, '{"exp":null}'::jsonb,
    '{"exp":"invalid"}'::jsonb, '{"role":"anon"}'::jsonb)) loop
    perform pg_temp.login(1,overrides);
    for relation in select tablename from pg_tables where schemaname='public' loop
      execute format('select count(*) from public.%I',relation) into n;
      perform pg_temp.assert_true(n=0,relation||' rejects invalid/incomplete claims');
    end loop;
    update public.profiles set display_name='forbidden';
    get diagnostics n = row_count;
    perform pg_temp.assert_true(n=0,'invalid/incomplete claims cannot update profile');
    update public.user_preferences set sound=false;
    get diagnostics n = row_count;
    perform pg_temp.assert_true(n=0,'invalid/incomplete claims cannot update preferences');
  end loop;
end $$;
select set_config('request.jwt.claims','{}',true);
select pg_temp.assert_true((select count(*)=0 from public.profiles),'missing claims deny access');
select pg_temp.login(1,'{"aud":["other","synthetic-habiting"]}');
select pg_temp.assert_true((select count(*)=1 from public.profiles),'audience arrays supported');
reset role;

-- Private tables remain inaccessible even with accepted test identity.
set local role authenticated;
select pg_temp.login(1);
do $$ declare relation text; begin
  foreach relation in array array['auth_trust','integration_credentials','integration_jobs'] loop
    perform pg_temp.expect_error(format('select * from private.%I',relation),'42501',relation||' private read denied');
    perform pg_temp.expect_error(format('insert into private.%I default values',relation),'42501',relation||' private insert denied');
    perform pg_temp.expect_error(format('update private.%I set %I=%I',relation,
      case when relation='auth_trust' then 'issuer' else 'user_id' end,
      case when relation='auth_trust' then 'issuer' else 'user_id' end),'42501',relation||' private update denied');
    perform pg_temp.expect_error(format('delete from private.%I',relation),'42501',relation||' private delete denied');
  end loop;
end $$;
reset role;
set local role anon;
do $$ declare relation text; begin
  for relation in select tablename from pg_tables where schemaname='public' loop
    perform pg_temp.expect_error(format('select * from public.%I',relation),'42501',relation||' anonymous read denied');
    perform pg_temp.expect_error(format('insert into public.%I default values',relation),'42501',relation||' anonymous insert denied');
    perform pg_temp.expect_error(format('update public.%I set %I=%I',relation,
      case when relation='profiles' then 'id' else 'user_id' end,
      case when relation='profiles' then 'id' else 'user_id' end),'42501',relation||' anonymous update denied');
    perform pg_temp.expect_error(format('delete from public.%I',relation),'42501',relation||' anonymous delete denied');
  end loop;
end $$;
reset role;

-- Constraints are checked as the local owner, independent of permission denials.
select pg_temp.expect_error($q$insert into public.profiles(auth_issuer,auth_subject,timezone)
  values('https://synthetic.invalid/habiting','opaque|user-1','UTC')$q$,'23505','identity mapping unique');
select pg_temp.expect_error($q$update public.profiles set timezone='not/a-zone'$q$,'23514','invalid IANA zone rejected');
select pg_temp.expect_error($q$insert into public.habit_settings_history(habit_id,user_id,effective_from,effective_until,tracking_type,daily_target)
  values(pg_temp.id(2,2),pg_temp.id(1,1),'2025-01-01','2026-01-01','counter',3)$q$,'23503','forged habit owner rejected');
select pg_temp.expect_error($q$insert into public.habit_settings_history(habit_id,user_id,effective_from,tracking_type,daily_target)
  values(pg_temp.id(2,1),pg_temp.id(1,1),'2026-02-01','counter',3)$q$,'23P01','habit intervals cannot overlap');
select pg_temp.expect_error($q$update public.habit_settings_history set daily_target=0$q$,'23514','target must be positive');
select pg_temp.expect_error($q$update public.habit_settings_history set tracking_type='boolean'$q$,'23514','boolean target must be one');
select pg_temp.expect_error($q$update public.habit_progress set progress_count=4$q$,'23514','over-target progress rejected');
select pg_temp.expect_error($q$update public.habit_progress set progress_count=-1$q$,'23514','negative progress rejected');
select pg_temp.expect_error($q$update public.habit_progress set target_snapshot=4$q$,'23503','forged target snapshot rejected');
select pg_temp.expect_error($q$update public.habit_progress set settings_version_id=pg_temp.id(3,2) where user_id=pg_temp.id(1,1)$q$,'23514','foreign settings rejected');
select pg_temp.expect_error($q$update public.habit_progress set local_date='2025-12-31'$q$,'23514','progress outside interval rejected');
select pg_temp.expect_error($q$insert into public.mutation_receipts select * from public.mutation_receipts limit 1$q$,'23505','receipt retry key unique');
select pg_temp.expect_error($q$update public.feedback_reports set sanitized_diagnostics='{}'$q$,'23514','diagnostics require consent');
select pg_temp.expect_error($q$update public.quit_streaks set started_at=statement_timestamp()+interval '1 day'$q$,'23514','future streak start rejected');
select pg_temp.expect_error($q$insert into public.streak_settings_history(streak_id,user_id,effective_from,effective_until,mode)
  values(pg_temp.id(6,2),pg_temp.id(1,1),'2025-01-01','2026-01-01','manual')$q$,'23503','forged streak parent rejected');
select pg_temp.expect_error($q$insert into public.streak_settings_history(streak_id,user_id,effective_from,mode)
  values(pg_temp.id(6,1),pg_temp.id(1,1),'2026-02-01','automatic')$q$,'23P01','streak mode intervals cannot overlap');
select pg_temp.expect_error($q$insert into public.streak_checkins select * from public.streak_checkins limit 1$q$,'23505','checkin per date unique');
select pg_temp.expect_error($q$insert into public.streak_events(streak_id,user_id,settings_version_id,event_type,occurred_at,local_date,recorded_timezone,request_id)
  values(pg_temp.id(6,1),pg_temp.id(1,1),pg_temp.id(7,1),'checkin','2026-12-18T13:00:00Z','2026-12-18','UTC',pg_temp.id(9,1))$q$,'23505','streak event request id unique');
select pg_temp.expect_error($q$update public.streak_checkins set last_event_id=pg_temp.id(8,2) where user_id=pg_temp.id(1,1)$q$,'23503','forged event parent rejected');
select pg_temp.expect_error($q$update public.achievements set habit_id=pg_temp.id(2,1)$q$,'23514','achievement has one entity');
select pg_temp.expect_error($q$insert into public.achievements(user_id,streak_id,milestone,achieved_date)
  values(pg_temp.id(1,1),pg_temp.id(6,1),1,'2026-12-19')$q$,'23505','earned milestone unique');
select pg_temp.expect_error($q$update public.integration_mappings set connection_id=pg_temp.id(10,2) where user_id=pg_temp.id(1,1)$q$,'23503','forged connection parent rejected');
select pg_temp.expect_error($q$update public.integration_mappings set habit_id=pg_temp.id(2,2) where user_id=pg_temp.id(1,1)$q$,'23P01','mapping cannot overlap other habit source');
select pg_temp.expect_error($q$update public.integration_mappings set habit_id=pg_temp.id(2,2), effective_from='2025-01-01', effective_until='2026-01-01' where user_id=pg_temp.id(1,1)$q$,'23503','forged mapping habit rejected independently');
select pg_temp.expect_error($q$update public.integration_mappings set metric='fitbit.steps'$q$,'23514','provider metric validated');
select pg_temp.expect_error($q$update public.integration_mappings set threshold='NaN'$q$,'23514','NaN threshold rejected');
select pg_temp.expect_error($q$update public.integration_daily_totals set value='Infinity'$q$,'23514','infinite summary rejected');
select pg_temp.expect_error($q$update public.integration_daily_totals set value=-1$q$,'23514','negative summary rejected');
select pg_temp.assert_true((select bool_and(value=0) from public.integration_daily_totals), 'explicit observed zero retained');
select pg_temp.expect_error($q$insert into public.integration_daily_totals select * from public.integration_daily_totals limit 1$q$,'23505','daily snapshot source key unique');
select pg_temp.expect_error($q$update private.integration_jobs set lease_token=pg_temp.id(99,1)$q$,'23514','lease requires token and expiry');
select pg_temp.expect_error($q$update private.integration_jobs set attempts=6$q$,'23514','retry limit bounded');

-- Adjacent versions preserve old fractions; inactive gaps remain in history.
update public.habit_settings_history set effective_until='2026-12-19' where id=pg_temp.id(3,1);
insert into public.habit_settings_history(id,habit_id,user_id,effective_from,effective_until,active,tracking_type,daily_target)
  values(pg_temp.id(30,1),pg_temp.id(2,1),pg_temp.id(1,1),'2026-12-19','2026-12-20',false,'counter',6);
insert into public.habit_settings_history(id,habit_id,user_id,effective_from,active,tracking_type,daily_target)
  values(pg_temp.id(31,1),pg_temp.id(2,1),pg_temp.id(1,1),'2026-12-20',true,'counter',6);
select pg_temp.assert_true((select target_snapshot=3 and progress_count=2 from public.habit_progress where user_id=pg_temp.id(1,1)), 'new target preserves historical fraction');
select pg_temp.expect_error($q$insert into public.habit_progress(habit_id,user_id,local_date,settings_version_id,target_snapshot,tracking_type_snapshot,recorded_timezone)
  values(pg_temp.id(2,1),pg_temp.id(1,1),'2026-12-19',pg_temp.id(30,1),6,'counter','UTC')$q$,'23514','archived date cannot earn progress');
select pg_temp.assert_true((select count(*)=0 from public.habit_progress where user_id=pg_temp.id(1,1) and local_date='2026-12-20'), 'eligible missing days have no fabricated row');

insert into public.streak_events(id,streak_id,user_id,settings_version_id,event_type,occurred_at,local_date,recorded_timezone,request_id)
  values(pg_temp.id(41,1),pg_temp.id(6,1),pg_temp.id(1,1),pg_temp.id(7,1),'correction','2026-12-18T13:00:00Z','2026-12-18','UTC',pg_temp.id(42,1));
update public.streak_checkins set state='withdrawn',last_event_id=pg_temp.id(41,1),version=version+1 where user_id=pg_temp.id(1,1);
select pg_temp.assert_true((select count(*)=1 from public.streak_checkins where user_id=pg_temp.id(1,1)), 'correction preserves one checkin projection');
select pg_temp.assert_true((select count(*)=2 from public.streak_events where user_id=pg_temp.id(1,1)), 'correction preserves original audit event');

-- Cascades remove only the deleted identity; reset events do not remove milestones.
insert into public.streak_events(streak_id,user_id,settings_version_id,event_type,occurred_at,local_date,recorded_timezone,request_id)
  values(pg_temp.id(6,1),pg_temp.id(1,1),pg_temp.id(7,1),'reset','2026-12-18T13:00:00Z','2026-12-18','UTC',pg_temp.id(40,1));
select pg_temp.assert_true((select count(*)=1 from public.achievements where user_id=pg_temp.id(1,1)), 'reset preserves milestones');
delete from public.profiles where id=pg_temp.id(1,1);
do $$ declare row record; owner_column text; n integer; begin
  for row in select schemaname,tablename from pg_tables where schemaname in ('public','private') and tablename<>'auth_trust' loop
    owner_column := case when row.tablename='profiles' then 'id' else 'user_id' end;
    execute format('select count(*) from %I.%I where %I=$1',row.schemaname,row.tablename,owner_column) into n using pg_temp.id(1,1);
    perform pg_temp.assert_true(n=0,row.tablename||' account deletion cascades');
    execute format('select count(*) from %I.%I where %I=$1',row.schemaname,row.tablename,owner_column) into n using pg_temp.id(1,2);
    perform pg_temp.assert_true(n=1,row.tablename||' preserves other account');
  end loop;
end $$;
rollback;
