-- TEST ONLY. Synthetic users and synthetic bank; no real question keys. All test rows rolled back.
begin;
do $$begin
 if has_table_privilege('anon','academy_private.exam_v2_items','SELECT') or has_table_privilege('authenticated','academy_private.exam_v2_items','SELECT') or has_table_privilege('authenticated','academy_private.exam_v2_attempts','SELECT') or has_table_privilege('authenticated','academy_private.exam_v2_attempts','INSERT') then raise exception 'Private bank or attempt exposed';end if;
 if has_function_privilege('anon','public.academy_exam_v2_start(smallint)','EXECUTE') or has_function_privilege('anon','public.academy_exam_v2_submit(uuid,jsonb)','EXECUTE') or has_function_privilege('anon','public.academy_exam_v2_history()','EXECUTE') then raise exception 'Anonymous RPC access';end if;
end $$;
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into auth.sessions(id,user_id) values('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into academy_private.exam_keys(lesson_id,answer_key,option_counts) values(1,array_fill(0::smallint,array[10]),array_fill(4::smallint,array[10])) on conflict(lesson_id) do nothing;
insert into public.academy_progress(user_id,lesson_id,stage,best_score,last_score) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',1,8,9,9);
insert into academy_private.exam_v2_versions(lesson_id,version) values(1,2),(1,3);
insert into academy_private.exam_v2_items(lesson_id,version,slot,variant,question_id,topic,prompt,options,correct_option_id,explanation,reviewed)
select 1,v,s,t,'synthetic-'||v||'-'||s||'-'||t,'topic-'||s,'Synthetic question '||s||'/'||t,
 '[{"id":"a","text":"One"},{"id":"b","text":"Two"},{"id":"c","text":"Three"},{"id":"d","text":"Four"}]'::jsonb,'a','Synthetic only',true
from generate_series(2,3) v cross join generate_series(1,10) s cross join generate_series(1,3) t;
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$begin
 if public.academy_exam_v2_start(1::smallint)->>'status' is distinct from 'unavailable' then raise exception 'Unexpected initial rollout';end if;
end $$;
reset role;
insert into academy_private.exam_v2_rollout(lesson_id,active_version,legacy_cutoff) values(1,2,now()-interval '1 day');
set local role authenticated;
do $$ declare r jsonb; a uuid; answers jsonb;
begin
 r:=public.academy_exam_v2_start(1::smallint);a:=(r->>'attempt_id')::uuid;
 if r->>'status' is distinct from 'open' or r->>'version' is distinct from '2' or jsonb_array_length(r->'questions')<>10 then raise exception 'Bad start';end if;
 if exists(select 1 from jsonb_array_elements(r->'questions') q where q ? 'correct_option_id' or q ? 'explanation' or jsonb_array_length(q->'options')<>4) or r ? 'key_map' then raise exception 'Answer key exposed';end if;
 if (select count(distinct split_part(q->>'id','-',3)) from jsonb_array_elements(r->'questions') q)<>10 then raise exception 'Missing unique slot';end if;
 if public.academy_exam_v2_start(1::smallint) is distinct from r then raise exception 'Unstable resume';end if;
 begin perform public.academy_exam_v2_submit(a,'{}'::jsonb);raise exception 'Incomplete answers accepted';exception when invalid_parameter_value then null;end;
 select jsonb_object_agg(q->>'id',case when ord<=7 then 'a' else 'b' end) into answers from jsonb_array_elements(r->'questions') with ordinality x(q,ord);
 perform set_config('phoenix.exam_test.start',r::text,true);
 perform set_config('phoenix.exam_test.answers',answers::text,true);
end $$;
reset role;
update academy_private.exam_v2_rollout set active_version=3 where lesson_id=1;
-- An administrative bank edit must not change the old snapshot's score.
update academy_private.exam_v2_items set correct_option_id='b' where lesson_id=1 and version=2;
set local role authenticated;
do $$ declare r jsonb:=current_setting('phoenix.exam_test.start')::jsonb; a uuid:=(r->>'attempt_id')::uuid; answers jsonb:=current_setting('phoenix.exam_test.answers')::jsonb; receipt jsonb;
begin
 if public.academy_exam_v2_start(1::smallint) is distinct from r then raise exception 'Version update broke resume';end if;
 begin perform public.academy_exam_v2_submit(a,answers||jsonb_build_object(r->'questions'->0->>'id','not-an-option'));raise exception 'Invalid option accepted';exception when invalid_parameter_value then null;end;
 receipt:=public.academy_exam_v2_submit(a,answers);
 if receipt->>'score' is distinct from '7' or receipt->>'passed' is distinct from 'true' or receipt->>'best_score' is distinct from '9' or jsonb_array_length(receipt->'topics_to_review')<>3 then raise exception 'Grade or historic progress error: %',receipt;end if;
 if public.academy_exam_v2_submit(a,answers) is distinct from receipt then raise exception 'Non-idempotent receipt';end if;
 if jsonb_array_length(public.academy_exam_v2_history()->'latest')<>1 or public.academy_exam_v2_history()->'latest'->0->>'attempt_id' is distinct from a::text then raise exception 'Receipt history missing';end if;
 if public.academy_exam_v2_history()->'recent'->0 ? 'key_map' or public.academy_exam_v2_history()->'recent'->0 ? 'questions' then raise exception 'Private history data exposed';end if;
 begin perform public.academy_submit_exam(1::smallint,array_fill(0::smallint,array[10]),gen_random_uuid());raise exception 'Legacy bypass after cutoff';exception when invalid_parameter_value then null;end;
 if (select count(*) from public.academy_attempts where id=a)<>1 then raise exception 'Duplicate credit';end if;
end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $$ declare a uuid:=(current_setting('phoenix.exam_test.start')::jsonb->>'attempt_id')::uuid; r jsonb;
begin
 if public.academy_exam_v2_submit(a,'{}'::jsonb)->>'status' is distinct from 'not_found' then raise exception 'Cross-user attempt access';end if;
 if jsonb_array_length(public.academy_exam_v2_history()->'recent')<>0 or jsonb_array_length(public.academy_exam_v2_history()->'latest')<>0 then raise exception 'Cross-user history access';end if;
 r:=public.academy_exam_v2_start(1::smallint);
 if r->>'version' is distinct from '3' or r->>'attempt_id'=a::text then raise exception 'New user/version isolation failed';end if;
 perform set_config('phoenix.exam_test.second',r::text,true);
end $$;
reset role;
update academy_private.exam_v2_attempts set started_at=now()-interval '2 days',expires_at=now()-interval '1 day' where id=(current_setting('phoenix.exam_test.second')::jsonb->>'attempt_id')::uuid;
set local role authenticated;
do $$begin
 if public.academy_exam_v2_submit((current_setting('phoenix.exam_test.second')::jsonb->>'attempt_id')::uuid,'{}'::jsonb)->>'status' is distinct from 'expired' then raise exception 'Expired attempt accepted';end if;
end $$;
reset role;
rollback;
