-- QuizWorld optional membership. Practice XP is NOT eligible for prizes.
create schema quizworld_private;
revoke all on schema quizworld_private from public, anon, authenticated;
create table public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  bonus_points integer not null default 100 check (bonus_points >= 0),
  practice_xp integer not null default 0 check (practice_xp >= 0),
  joined_at timestamptz not null default now()
);
create table public.member_practice_rounds (
  user_id uuid not null references public.member_profiles(user_id) on delete cascade,
  round_id uuid not null,
  mode text not null check (mode in ('classic','marathon','daily')),
  play_day date not null,
  awarded_xp integer not null check (awarded_xp between 0 and 120),
  created_at timestamptz not null default now(),
  primary key(user_id,round_id)
);
create unique index member_daily_once on public.member_practice_rounds(user_id,play_day) where mode='daily';
create index member_practice_day on public.member_practice_rounds(user_id,play_day);
alter table public.member_profiles enable row level security;
alter table public.member_practice_rounds enable row level security;
revoke all on public.member_profiles, public.member_practice_rounds from public, anon, authenticated;
grant select on public.member_profiles to authenticated;
create policy read_own_member_profile on public.member_profiles for select to authenticated
using ((select auth.uid()) = user_id);
-- No direct insert/update/delete for either table by clients, even their own.
-- A verified, non-anonymous account receives its welcome bonus exactly once.
create function quizworld_private.create_confirmed_member()
returns trigger language plpgsql security definer set search_path = '' as $$
declare nickname text;
begin
  if new.email_confirmed_at is not null and not coalesce(new.is_anonymous,false) then
    nickname := pg_catalog.left(pg_catalog.btrim(coalesce(new.raw_user_meta_data->>'display_name','')),24);
    if pg_catalog.char_length(nickname)<2 then nickname := 'Oyuncu'; end if;
    insert into public.member_profiles(user_id, display_name) values(new.id,nickname)
      on conflict (user_id) do nothing;
  end if;
  return new;
end; $$;
revoke all on function quizworld_private.create_confirmed_member() from public,anon,authenticated;
create trigger quizworld_confirmed_member after insert or update of email_confirmed_at on auth.users
for each row execute function quizworld_private.create_confirmed_member();
-- Server-calculated recreational XP only. The existing public question bank and
-- client-generated rounds cannot prove honest play. Never use these XP for prizes.
create function quizworld_private.record_practice(p_round_id uuid,p_mode text,p_answers jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Europe/Istanbul')::date;
  required_count integer;
  total_count integer;
  correct_count integer;
  valid_options integer;
  award integer;
  inserted integer;
  existing integer;
begin
  if uid is null or p_round_id is null or p_mode is null or p_mode not in ('classic','marathon','daily') then
    raise exception 'invalid_round' using errcode='22023';
  end if;
  if p_answers is null or jsonb_typeof(p_answers)<>'array' or octet_length(p_answers::text)>24000 then
    raise exception 'invalid_round' using errcode='22023';
  end if;
  required_count := case when p_mode='classic' then 5 else 10 end;
  if jsonb_array_length(p_answers)<>required_count then raise exception 'invalid_round' using errcode='22023'; end if;
  if exists(select 1 from jsonb_array_elements(p_answers) e where jsonb_typeof(e)<>'object'
       or coalesce(jsonb_typeof(e->'question'),'')<>'string' or not (e?'answer')
       or coalesce(jsonb_typeof(e->'answer'),'') not in ('string','null')) then
    raise exception 'invalid_round' using errcode='22023';
  end if;
  if (select count(distinct e->>'question') from jsonb_array_elements(p_answers) e)<>required_count then
    raise exception 'invalid_round' using errcode='22023';
  end if;
  -- Serialize writes per verified member, including retry and daily-once checks.
  perform 1 from public.member_profiles where user_id=uid for update;
  if not found then raise exception 'member_required' using errcode='42501'; end if;
  select awarded_xp into existing from public.member_practice_rounds where user_id=uid and round_id=p_round_id;
  if found then return existing; end if;
  if p_mode='daily' and exists(select 1 from public.member_practice_rounds where user_id=uid and mode='daily' and play_day=today) then return 0; end if;
  if (select count(*) from public.member_practice_rounds where user_id=uid and play_day=today)>=100 then
    raise exception 'practice_limit' using errcode='22023';
  end if;
  select count(*), count(*) filter(where e->>'answer'=q.options->>q.correct_index::integer),
    count(*) filter(where e->'answer'='null'::jsonb or q.options ? (e->>'answer'))
    into total_count,correct_count,valid_options
    from jsonb_array_elements(p_answers) e join public.quiz_questions q on q.question_text=e->>'question';
  if total_count<>required_count or valid_options<>required_count then
    raise exception 'invalid_round' using errcode='22023';
  end if;
  award := correct_count*10 + case when p_mode='daily' then 20 else 0 end;
  insert into public.member_practice_rounds(user_id,round_id,mode,play_day,awarded_xp)
  values(uid,p_round_id,p_mode,today,award) on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted=0 then return 0; end if;
  update public.member_profiles set practice_xp=practice_xp+award where user_id=uid;
  return award;
end; $$;
revoke all on function quizworld_private.record_practice(uuid,text,jsonb) from public,anon,authenticated;
grant usage on schema quizworld_private to authenticated;
grant execute on function quizworld_private.record_practice(uuid,text,jsonb) to authenticated;
create function public.record_member_practice(p_round_id uuid,p_mode text,p_answers jsonb)
returns integer language sql security invoker set search_path = '' as $$
  select quizworld_private.record_practice(p_round_id,p_mode,p_answers);
$$;
revoke all on function public.record_member_practice(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.record_member_practice(uuid,text,jsonb) to authenticated;
