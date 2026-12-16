-- Ephemeral CI database only. Synthetic accounts are rolled back.
do $$ begin
 if exists(select 1 from academy_private.exam_keys where lesson_id between 1 and 7) then raise exception 'Unexpected baseline seed in structural rehearsal';end if;
 if exists(select 1 from (values (8::smallint,ARRAY[1,2,0,3,1,2,0,3,1,2]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]),
 (9::smallint,ARRAY[2,0,3,1,2,3,0,1,3,0]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]),
 (10::smallint,ARRAY[1,2,1,0,3,2,1,3,0,2]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]),
 (11::smallint,ARRAY[1,2,0,3,1,2,0,3,1,2]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]),
 (12::smallint,ARRAY[1,2,0,3,1,2,0,3,1,2]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]),
 (13::smallint,ARRAY[2,0,3,1,0,3,2,1,3,0]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]),
 (14::smallint,ARRAY[1,3,0,2,1,3,0,2,3,1]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]),
 (15::smallint,ARRAY[1,2,0,3,1,2,3,0,2,1]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[])) as expected(lesson_id,answer_key,option_counts)
 left join academy_private.exam_keys k using(lesson_id)
 where k.answer_key is distinct from expected.answer_key or k.option_counts is distinct from expected.option_counts) then raise exception 'Release assessment keys missing or changed';end if;
 if exists(select 1 from academy_private.exam_keys where lesson_id>=16) or has_table_privilege('anon','academy_private.exam_keys','SELECT') or has_table_privilege('authenticated','academy_private.exam_keys','SELECT') then raise exception 'Unpublished key or unsafe permission';end if;
end $$;
begin;
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into auth.sessions(id,user_id) values('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$ declare r jsonb;begin
 perform public.academy_visit_stage(15::smallint,5::smallint);
 if not exists(select 1 from public.academy_progress where lesson_id=15 and stage=5 and not completed) then raise exception 'Stage not saved';end if;
 r:=public.academy_save_note_checked(15::smallint,'reflection','Synthetic note','');
 if r->>'status' is distinct from 'saved' then raise exception 'Note not saved';end if;
 r:=public.academy_submit_exam(15::smallint,ARRAY[1,2,0,3,1,2,0,1,3,2]::smallint[],'10000000-0000-4000-8000-000000000001');
 if r->>'score' is distinct from '6' or r->>'completed' is distinct from 'false' then raise exception 'Day 15 fail threshold';end if;
 r:=public.academy_submit_exam(15::smallint,ARRAY[1,2,0,3,1,2,3,1,3,2]::smallint[],'10000000-0000-4000-8000-000000000002');
 if r->>'score' is distinct from '7' or r->>'completed' is distinct from 'true' then raise exception 'Day 15 pass threshold';end if;
 r:=public.academy_submit_exam(15::smallint,ARRAY[1,2,0,3,1,2,3,0,2,1]::smallint[],'10000000-0000-4000-8000-000000000003');
 if r->>'score' is distinct from '10' or r->>'best_score' is distinct from '10' then raise exception 'Day 15 full credit';end if;
 r:=public.academy_submit_exam(15::smallint,ARRAY[1,2,0,3,1,2,3,0,2,1]::smallint[],'10000000-0000-4000-8000-000000000003');
 if (select count(*) from public.academy_attempts where lesson_id=15)<>3 then raise exception 'Duplicate attempt';end if;
 r:=public.academy_submit_exam(15::smallint,ARRAY[1,2,0,3,1,2,0,1,3,2]::smallint[],'10000000-0000-4000-8000-000000000004');
 if r->>'best_score' is distinct from '10' or r->>'last_score' is distinct from '6' or r->>'completed' is distinct from 'true' then raise exception 'Credit lost after retry';end if;
 begin perform public.academy_submit_exam(16::smallint,ARRAY[1,2,0,3,1,2,3,0,2,1]::smallint[],gen_random_uuid());raise exception 'Unpublished day accepted';exception when invalid_parameter_value then null;end;
 begin perform public.academy_submit_exam(15::smallint,ARRAY[4,2,0,3,1,2,3,0,2,1]::smallint[],gen_random_uuid());raise exception 'Invalid option accepted';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $$ begin if exists(select 1 from public.academy_progress where lesson_id=15) or exists(select 1 from public.academy_attempts where lesson_id=15) or exists(select 1 from public.academy_notes where lesson_id=15) then raise exception 'Cross-account assessment data';end if;end $$;
rollback;
select 'PASS: day 15 scoring, thresholds, idempotence, retained credit, invalid inputs and account isolation' as result;
