-- Disposable synthetic accounts; never send an email; transaction rolled back.
begin;
insert into auth.users(id,aud,role,email,raw_user_meta_data,is_anonymous)
values ('146b25ae-5ad8-431d-8be3-62c652681be1','authenticated','authenticated','quizworld-v011-test-a@example.invalid','{"display_name":"Deneme A"}',false),
('146b25ae-5ad8-431d-8be3-62c652681be2','authenticated','authenticated','quizworld-v011-test-b@example.invalid','{"display_name":"Deneme B"}',false);
do $$ begin if exists(select 1 from public.member_profiles where user_id in ('146b25ae-5ad8-431d-8be3-62c652681be1','146b25ae-5ad8-431d-8be3-62c652681be2')) then raise exception 'unconfirmed profile created'; end if; end $$;
update auth.users set email_confirmed_at=now() where id in ('146b25ae-5ad8-431d-8be3-62c652681be1','146b25ae-5ad8-431d-8be3-62c652681be2');
update auth.users set email_confirmed_at=now() where id='146b25ae-5ad8-431d-8be3-62c652681be1';
select set_config('quizworld.test.answers',(select jsonb_agg(jsonb_build_object('question',question_text,'answer',options->>correct_index::integer))::text from (select * from public.quiz_questions limit 5) q),true);
select set_config('quizworld.test.daily',(select jsonb_agg(jsonb_build_object('question',question_text,'answer',options->>correct_index::integer))::text from (select * from public.quiz_questions limit 10) q),true);
set local role authenticated;
select set_config('request.jwt.claim.sub','146b25ae-5ad8-431d-8be3-62c652681be1',true);
do $$ declare a jsonb:=current_setting('quizworld.test.answers')::jsonb; d jsonb:=current_setting('quizworld.test.daily')::jsonb; begin
 if (select count(*) from public.member_profiles)<>1 then raise exception 'RLS failed'; end if;
 if (select bonus_points from public.member_profiles)<>100 then raise exception 'bonus failed'; end if;
 if public.record_member_practice('c288d6a5-62ad-4b2c-a1d4-8a3c24425061','classic',a)<>50 then raise exception 'XP failed'; end if;
 if public.record_member_practice('c288d6a5-62ad-4b2c-a1d4-8a3c24425061','classic',a)<>50 then raise exception 'retry failed'; end if;
 if (select practice_xp from public.member_profiles)<>50 then raise exception 'double XP'; end if;
 if public.record_member_practice('c288d6a5-62ad-4b2c-a1d4-8a3c24425063','daily',d)<>120 then raise exception 'daily XP failed'; end if;
 if public.record_member_practice('c288d6a5-62ad-4b2c-a1d4-8a3c24425064','daily',d)<>0 then raise exception 'daily replay failed'; end if;
 if (select practice_xp from public.member_profiles)<>170 then raise exception 'daily duplicate XP'; end if;
 begin update public.member_profiles set bonus_points=99999; raise exception 'update not denied'; exception when insufficient_privilege then null; end;
 begin perform public.record_member_practice('c288d6a5-62ad-4b2c-a1d4-8a3c24425062','classic','[]'::jsonb); raise exception 'invalid accepted'; exception when invalid_parameter_value then null; end;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform * from public.member_profiles; raise exception 'anonymous select not denied'; exception when insufficient_privilege then null; end;
 begin perform public.record_member_practice('c288d6a5-62ad-4b2c-a1d4-8a3c24425062','classic','[]'::jsonb); raise exception 'anonymous RPC not denied'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'PASS: verified bonus, ownership, XP, daily-once, idempotency, invalid payload, anonymous denial' as result;
rollback;
