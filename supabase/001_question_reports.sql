-- QuizWorld report-only API. Run in a new project as a migration.
begin;
create table public.quiz_questions (
  question_text text primary key check (char_length(question_text) between 1 and 600),
  category text not null,
  options jsonb not null check (jsonb_typeof(options)='array' and jsonb_array_length(options)=4),
  correct_index smallint not null check (correct_index between 0 and 3),
  difficulty text not null check (difficulty in ('easy','medium','hard'))
);
create table public.question_reports (
  request_id uuid primary key,
  question_text text not null references public.quiz_questions(question_text),
  reason text not null check (reason in ('wrong_answer','options','unclear','typo','other')),
  note text not null default '' check (char_length(note)<=400),
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','reviewing','resolved','dismissed'))
);
create index question_reports_created_idx on public.question_reports(created_at);
create index question_reports_question_created_idx on public.question_reports(question_text,created_at);
alter table public.quiz_questions enable row level security;
alter table public.question_reports enable row level security;
revoke all on table public.quiz_questions,public.question_reports from public,anon,authenticated;
-- No direct public table access. Only the server-side function can call this RPC.
grant select on public.quiz_questions to service_role;
grant select,insert on public.question_reports to service_role;
create function public.submit_question_report(p_question text,p_reason text,p_note text,p_request_id uuid)
returns text language plpgsql security invoker set search_path = '' as $$
begin
  if p_request_id is null or p_question is null or char_length(p_question) not between 1 and 600
     or p_reason is null or p_reason not in ('wrong_answer','options','unclear','typo','other')
     or p_note is null or char_length(p_note)>400 then
    return 'invalid';
  end if;
  -- Serialize this small workload so concurrent requests cannot bypass caps.
  perform pg_catalog.pg_advisory_xact_lock(180726,7);
  if exists(select 1 from public.question_reports where request_id=p_request_id) then
    if exists(select 1 from public.question_reports where request_id=p_request_id
      and question_text=p_question and reason=p_reason and note=p_note) then return 'accepted'; end if;
    return 'invalid';
  end if;
  if not exists(select 1 from public.quiz_questions where question_text=p_question) then return 'invalid'; end if;
  -- Bounded anonymous writes, not a complete bot defense. Add CAPTCHA/rate limiting before wider launch.
  if (select count(*) from public.question_reports where created_at > now()-interval '1 hour')>=100
    or (select count(*) from public.question_reports where created_at > now()-interval '1 day')>=500
    or (select count(*) from public.question_reports where question_text=p_question and created_at > now()-interval '1 day')>=20 then
    return 'limited';
  end if;
  insert into public.question_reports(request_id,question_text,reason,note)
  values(p_request_id,p_question,p_reason,p_note);
  return 'accepted';
end; $$;
revoke all on function public.submit_question_report(text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.submit_question_report(text,text,text,uuid) to service_role;
commit;
