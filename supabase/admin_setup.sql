-- QuizWorld v0.14: administrator access, fail closed. No administrator is granted by this script.
-- Apply once as project database owner. The two tables are in a non-exposed schema.
create schema quizworld_admin_private;
revoke all on schema quizworld_admin_private from public,anon,authenticated;
grant usage on schema quizworld_admin_private to authenticated;
create table quizworld_admin_private.registry (
  user_id uuid primary key references auth.users(id) on delete cascade,
  factor_id uuid references auth.mfa_factors(id) on delete set null,
  created_at timestamptz not null default now()
);
create table quizworld_admin_private.report_audit (
  audit_id bigint generated always as identity primary key,
  actor_id uuid not null,
  report_id uuid not null,
  old_status text not null,
  new_status text not null,
  changed_at timestamptz not null default now()
);
alter table quizworld_admin_private.registry enable row level security;
alter table quizworld_admin_private.report_audit enable row level security;
revoke all on all tables in schema quizworld_admin_private from public,anon,authenticated;
-- The database owner provisions a dedicated, verified user with factor_id NULL.
-- After the owner confirms the authenticator enrollment in person, only the owner
-- binds that user's verified TOTP factor ID. Removing the registry row or factor
-- immediately disables data access, even if a JWT is still valid.
create function quizworld_admin_private.access_state()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare uid uuid:=auth.uid(); approved uuid;
begin
  if uid is null or not exists(
    select 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null
      and not coalesce(u.is_anonymous,false) and (u.banned_until is null or u.banned_until<=now())
  ) or not exists(
    select 1 from auth.sessions s where s.user_id=uid and s.id::text=auth.jwt()->>'session_id'
      and s.created_at>now()-interval '30 minutes' and (s.not_after is null or s.not_after>now())
  ) then return jsonb_build_object('state','denied'); end if;
  select r.factor_id into approved from quizworld_admin_private.registry r where r.user_id=uid;
  if not found then return jsonb_build_object('state','denied'); end if;
  if approved is null then return jsonb_build_object('state','setup'); end if;
  if not exists(select 1 from auth.mfa_factors f where f.id=approved and f.user_id=uid
    and f.factor_type::text='totp' and f.status::text='verified') then
    return jsonb_build_object('state','denied');
  end if;
  if coalesce(auth.jwt()->>'aal','')<>'aal2' or not exists(
    select 1 from auth.sessions s where s.user_id=uid and s.id::text=auth.jwt()->>'session_id'
    and s.aal::text='aal2' and s.factor_id=approved
  ) then return jsonb_build_object('state','mfa','factor_id',approved); end if;
  return jsonb_build_object('state','ready');
end $$;
create function quizworld_admin_private.require_admin()
returns void language plpgsql stable security definer set search_path='' as $$
begin
  if quizworld_admin_private.access_state()->>'state' is distinct from 'ready' then
    raise exception 'admin_denied' using errcode='42501';
  end if;
end $$;
create function quizworld_admin_private.overview()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform quizworld_admin_private.require_admin();
  return jsonb_build_object(
    'members',(select count(*) from public.member_profiles p where not exists(select 1 from quizworld_admin_private.registry a where a.user_id=p.user_id)),
    'rounds',(select count(*) from public.member_practice_rounds p where not exists(select 1 from quizworld_admin_private.registry a where a.user_id=p.user_id)),
    'open_reports',(select count(*) from public.question_reports where status in ('new','reviewing')),
    'reports',(select count(*) from public.question_reports));
end $$;
create function quizworld_admin_private.report_page(p_status text,p_offset integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform quizworld_admin_private.require_admin();
  if p_status is null or p_status not in ('all','new','reviewing','resolved','dismissed')
      or p_offset is null or p_offset<0 or p_offset>100000 then
    raise exception 'invalid_filter' using errcode='22023'; end if;
  return coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc,r.request_id desc)
    from (select request_id,question_text,reason,note,created_at,status from public.question_reports
      where p_status='all' or status=p_status order by created_at desc,request_id desc limit 25 offset p_offset) r),'[]'::jsonb);
end $$;
create function quizworld_admin_private.update_report(p_id uuid,p_previous text,p_status text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  perform quizworld_admin_private.require_admin();
  if p_id is null or p_previous is null or p_status is null
    or p_previous not in ('new','reviewing','resolved','dismissed')
    or p_status not in ('new','reviewing','resolved','dismissed')
    or p_previous=p_status then raise exception 'invalid_status' using errcode='22023'; end if;
  update public.question_reports set status=p_status where request_id=p_id and status=p_previous;
  if not found then return false; end if;
  insert into quizworld_admin_private.report_audit(actor_id,report_id,old_status,new_status)
    values(auth.uid(),p_id,p_previous,p_status);
  return true;
end $$;
revoke all on all functions in schema quizworld_admin_private from public,anon,authenticated;
grant execute on function quizworld_admin_private.access_state(),quizworld_admin_private.overview(),
  quizworld_admin_private.report_page(text,integer),quizworld_admin_private.update_report(uuid,text,text) to authenticated;
-- Public endpoints are SECURITY INVOKER. Privileged implementations are private.
create function public.qw_admin_access() returns jsonb language sql stable security invoker set search_path=''
as $$ select quizworld_admin_private.access_state() $$;
create function public.qw_admin_overview() returns jsonb language sql stable security invoker set search_path=''
as $$ select quizworld_admin_private.overview() $$;
create function public.qw_admin_reports(p_status text,p_offset integer) returns jsonb language sql stable security invoker set search_path=''
as $$ select quizworld_admin_private.report_page(p_status,p_offset) $$;
create function public.qw_admin_update_report(p_id uuid,p_previous text,p_status text) returns boolean language sql security invoker set search_path=''
as $$ select quizworld_admin_private.update_report(p_id,p_previous,p_status) $$;
revoke all on function public.qw_admin_access(),public.qw_admin_overview(),public.qw_admin_reports(text,integer),public.qw_admin_update_report(uuid,text,text) from public,anon,authenticated;
grant execute on function public.qw_admin_access(),public.qw_admin_overview(),public.qw_admin_reports(text,integer),public.qw_admin_update_report(uuid,text,text) to authenticated;
