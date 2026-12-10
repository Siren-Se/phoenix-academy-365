-- TEST ONLY: synthetic roster, no production data.
do $$ begin
 if has_function_privilege('anon','public.academy_owner_week_one(text,integer)','EXECUTE') or has_function_privilege('anon','academy_private.owner_week_one(text,integer)','EXECUTE') then raise exception 'Anonymous roster access';end if;
end $$;
begin;
insert into auth.users(id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),('cccccccc-cccc-4ccc-8ccc-cccccccccccc'),('dddddddd-dddd-4ddd-8ddd-dddddddddddd'),('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee');
insert into auth.sessions(id,user_id) values('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into academy_private.owners(user_id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
insert into public.academy_profiles(user_id,display_name) values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Synthetic eligible'),('cccccccc-cccc-4ccc-8ccc-cccccccccccc','Synthetic week');
insert into public.academy_progress(user_id,lesson_id,best_score,last_score,stage)
select id,n,7,7,8 from auth.users cross join generate_series(1,7) n where id in ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','cccccccc-cccc-4ccc-8ccc-cccccccccccc');
insert into public.academy_progress(user_id,lesson_id,best_score,last_score,stage) values('dddddddd-dddd-4ddd-8ddd-dddddddddddd',1,6,6,8),('dddddddd-dddd-4ddd-8ddd-dddddddddddd',2,7,7,8);
insert into public.academy_practice_results(user_id,week,score) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',1,7),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',1,0),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',1,3),('dddddddd-dddd-4ddd-8ddd-dddddddddddd',1,7);
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$ declare r jsonb;begin
 r:=public.academy_owner_week_one('all',0);
 if r is null or r->'counts' is distinct from '{"all":4,"eligible":1,"week":2,"awaiting":1,"progress":1,"not_started":1,"beacon":1}'::jsonb or jsonb_array_length(r->'rows')<>4 then raise exception 'Incorrect roster totals %',r;end if;
 if r->'rows'->0->>'display_name'<>'Synthetic eligible' or r->'rows'->0->>'beacon_score'<>'3' or r->'rows'->0->>'status'<>'eligible' then raise exception 'Eligible and best score mismatch';end if;
 if r->'rows'->2->>'days'<>'1' or r->'rows'->2->>'status'<>'progress' or r->'rows'->2->>'beacon_score'<>'7' then raise exception 'Beacon alone incorrectly qualified';end if;
 if (public.academy_owner_week_one('week',0)->>'total')::int<>1 or (public.academy_owner_week_one('eligible',1)->>'total')::int<>1 or jsonb_array_length(public.academy_owner_week_one('eligible',1)->'rows')<>0 then raise exception 'Filter or offset mismatch';end if;
 begin perform public.academy_owner_week_one('invalid',0);raise exception 'Invalid filter accepted';exception when invalid_parameter_value then null;end;
 begin perform public.academy_owner_week_one('all',-1);raise exception 'Invalid offset accepted';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $$ begin if public.academy_owner_week_one('all',0) is not null then raise exception 'Wrong session allowed';end if;end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $$ begin if public.academy_owner_week_one('all',0) is not null or academy_private.owner_week_one('all',0) is not null then raise exception 'Nonowner roster access';end if;end $$;
rollback;
select 'PASS owner roster: distinct days, score zero accepted, best score, filters, owner excluded, session and nonowner isolation' as result;
