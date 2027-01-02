-- Run together with admin_setup.sql inside a single transaction that rolls back.
-- No emails, no persistent synthetic users, no permanent report changes.
insert into auth.users(id,aud,role,email,email_confirmed_at,is_anonymous)
values ('becc4e7d-2000-4000-8000-000000000001','authenticated','authenticated','qw-admin-test@example.invalid',now(),false),
('becc4e7d-2000-4000-8000-000000000002','authenticated','authenticated','qw-member-test@example.invalid',now(),false);
insert into auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at)
values ('becc4e7d-2000-4000-8000-000000000011','becc4e7d-2000-4000-8000-000000000001','totp','verified',now(),now()),
('becc4e7d-2000-4000-8000-000000000012','becc4e7d-2000-4000-8000-000000000001','totp','verified',now(),now());
insert into auth.sessions(id,user_id,created_at,updated_at,aal,factor_id)
values ('becc4e7d-2000-4000-8000-000000000021','becc4e7d-2000-4000-8000-000000000001',now(),now(),'aal2','becc4e7d-2000-4000-8000-000000000011'),
('becc4e7d-2000-4000-8000-000000000022','becc4e7d-2000-4000-8000-000000000002',now(),now(),'aal1',null),
('becc4e7d-2000-4000-8000-000000000023','becc4e7d-2000-4000-8000-000000000001',now(),now(),'aal2','becc4e7d-2000-4000-8000-000000000012'),
('becc4e7d-2000-4000-8000-000000000024','becc4e7d-2000-4000-8000-000000000001',now()-interval '31 minutes',now(),'aal2','becc4e7d-2000-4000-8000-000000000011');
insert into quizworld_admin_private.registry(user_id) values ('becc4e7d-2000-4000-8000-000000000001');
insert into public.question_reports(request_id,question_text,reason,note)
select 'becc4e7d-2000-4000-8000-000000000031',question_text,'other','rollback test' from public.quiz_questions limit 1;
set local role anon;
do $$ begin
  begin perform public.qw_admin_access();raise exception 'anonymous allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','becc4e7d-2000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"becc4e7d-2000-4000-8000-000000000002","session_id":"becc4e7d-2000-4000-8000-000000000022","aal":"aal2","user_metadata":{"admin":true}}',true);
do $$ begin
  if public.qw_admin_access()->>'state'<>'denied' then raise exception 'ordinary member allowed';end if;
  begin perform public.qw_admin_overview();raise exception 'stats allowed';exception when insufficient_privilege then null;end;
  begin perform public.qw_admin_reports('all',0);raise exception 'reports allowed';exception when insufficient_privilege then null;end;
  begin perform public.qw_admin_update_report('becc4e7d-2000-4000-8000-000000000031','new','resolved');raise exception 'write allowed';exception when insufficient_privilege then null;end;
  begin perform * from quizworld_admin_private.registry;raise exception 'registry allowed';exception when insufficient_privilege then null;end;
  begin perform * from quizworld_admin_private.report_audit;raise exception 'audit allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','becc4e7d-2000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"becc4e7d-2000-4000-8000-000000000001","session_id":"becc4e7d-2000-4000-8000-000000000021","aal":"aal2"}',true);
do $$ begin
  if public.qw_admin_access()->>'state'<>'setup' then raise exception 'pending not isolated';end if;
  begin perform public.qw_admin_overview();raise exception 'pending allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
update quizworld_admin_private.registry set factor_id='becc4e7d-2000-4000-8000-000000000011' where user_id='becc4e7d-2000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"becc4e7d-2000-4000-8000-000000000001","session_id":"becc4e7d-2000-4000-8000-000000000021","aal":"aal1"}',true);
do $$ begin
  if public.qw_admin_access()->>'state'<>'mfa' then raise exception 'aal1 allowed';end if;
  begin perform public.qw_admin_overview();raise exception 'aal1 allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"becc4e7d-2000-4000-8000-000000000001","session_id":"becc4e7d-2000-4000-8000-000000000023","aal":"aal2"}',true);
do $$ begin if public.qw_admin_access()->>'state'<>'mfa' then raise exception 'wrong factor allowed';end if;end $$;
select set_config('request.jwt.claims','{"sub":"becc4e7d-2000-4000-8000-000000000001","session_id":"becc4e7d-2000-4000-8000-000000000024","aal":"aal2"}',true);
do $$ begin if public.qw_admin_access()->>'state'<>'denied' then raise exception 'expired session allowed';end if;end $$;
select set_config('request.jwt.claims','{"sub":"becc4e7d-2000-4000-8000-000000000001","session_id":"becc4e7d-2000-4000-8000-000000000021","aal":"aal2"}',true);
do $$ begin
 if public.qw_admin_access()->>'state'<>'ready' then raise exception 'valid admin denied';end if;
 if public.qw_admin_overview()->>'members' is null then raise exception 'stats missing';end if;
 if not exists(select 1 from jsonb_array_elements(public.qw_admin_reports('all',0)) r where r->>'request_id'='becc4e7d-2000-4000-8000-000000000031') then raise exception 'report missing';end if;
 if not public.qw_admin_update_report('becc4e7d-2000-4000-8000-000000000031','new','reviewing') then raise exception 'write failed';end if;
 if public.qw_admin_update_report('becc4e7d-2000-4000-8000-000000000031','new','resolved') then raise exception 'stale update allowed';end if;
 begin update public.question_reports set status='resolved';raise exception 'direct write allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if (select count(*) from quizworld_admin_private.report_audit where report_id='becc4e7d-2000-4000-8000-000000000031' and actor_id='becc4e7d-2000-4000-8000-000000000001' and old_status='new' and new_status='reviewing')<>1 then raise exception 'audit missing';end if;
end $$;
delete from quizworld_admin_private.registry where user_id='becc4e7d-2000-4000-8000-000000000001';
set local role authenticated;
do $$ begin
 if public.qw_admin_access()->>'state'<>'denied' then raise exception 'revoked administrator allowed';end if;
 begin perform public.qw_admin_overview();raise exception 'revoked read allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;
select 'PASS: anonymous, member, pending, AAL1, wrong factor, timeout, approved MFA, bounded writes, audit, revocation' as result;
