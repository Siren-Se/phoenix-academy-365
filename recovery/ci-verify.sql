-- TEST ONLY: run on the ephemeral CI database after schema-replay.sql.
do $check$
declare n int;
begin
 select count(*) into n from pg_class c join pg_namespace s on s.oid=c.relnamespace where c.relkind='r' and (s.nspname='academy_private' or s.nspname='public' and c.relname like 'academy_%') and c.relrowsecurity;
 if n<>16 then raise exception 'Expected 16 RLS tables, found %',n;end if;
 if exists(select 1 from academy_private.owners) or exists(select 1 from academy_private.exam_keys) or exists(select 1 from auth.users) then raise exception 'Structural replay contains private seed data';end if;
 if exists(select 1 from academy_private.beyond_exam_configs where enabled or jsonb_array_length(questions)>0) then raise exception 'Exam bank exposed or activated';end if;
 if (select count(*) from academy_private.beyond_exam_configs)<>2 then raise exception 'Missing exam metadata';end if;
 if has_table_privilege('authenticated','public.academy_progress','UPDATE') or has_table_privilege('authenticated','public.academy_beyond_exam_attempts','INSERT') or has_table_privilege('authenticated','public.academy_beyond_exam_attempts','UPDATE') or has_table_privilege('authenticated','academy_private.exam_keys','SELECT') or has_table_privilege('authenticated','academy_private.beyond_exam_configs','SELECT') or has_function_privilege('anon','public.academy_beyond_exam_status()','EXECUTE') then raise exception 'Unsafe permission';end if;
end $check$;
begin;
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into auth.sessions(id,user_id) values('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into academy_private.owners(user_id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $check$
declare r jsonb;
begin
 r:=public.academy_save_note_checked(1::smallint,'reflection','Synthetic A','');if r->>'status'<>'saved' then raise exception 'Note save failed';end if;
 r:=public.academy_save_note_checked(1::smallint,'reflection','Synthetic B','');if r->>'status'<>'conflict' then raise exception 'Conflict not detected';end if;
 r:=public.academy_save_course_checked('yale-psyc-110','lecture-1',true,'',false,'');if r->>'status'<>'saved' then raise exception 'Course save failed';end if;
 r:=public.academy_beyond_exam_start('yale-psyc-110','midterm');if r->>'status'<>'unavailable' then raise exception 'Production exam unlocked';end if;
 if public.academy_owner_dashboard_v2() is null then raise exception 'Synthetic owner denied';end if;
 if not (public.academy_export_my_learning()->'notes') @> '[{"reflection":"Synthetic A"}]'::jsonb then raise exception 'Export missing note';end if;
end $check$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $check$
begin
 if exists(select 1 from public.academy_notes) or exists(select 1 from public.academy_course_study) then raise exception 'Cross-account read';end if;
 if public.academy_owner_dashboard_v2() is not null then raise exception 'Nonowner dashboard accessible';end if;
end $check$;
rollback;
select 'PASS: replay, RLS, closed exams, synthetic notes, owner guard, export' as result;

-- Variable practice totals, old rows remain interpretable.
begin;
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
insert into public.academy_beyond_events(user_id,event_id,course_key,unit_key,kind,last_score,best_score,attempts,score_total) values(auth.uid(),gen_random_uuid(),'synthetic','unit','basic',12,12,1,12);
do $$ begin begin insert into public.academy_beyond_events(user_id,event_id,course_key,unit_key,kind,last_score,best_score,attempts,score_total) values(auth.uid(),gen_random_uuid(),'synthetic','unit','basic',13,13,1,12);raise exception 'Invalid score accepted';exception when check_violation then null;end;end $$;
rollback;

-- Release 61: owner-only aggregate endpoint, no additional table privileges.
begin;
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into auth.sessions(id,user_id) values('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into academy_private.owners(user_id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$ declare b jsonb;begin b:=public.academy_owner_dashboard_v3()->'beyond';if b is null or (b->>'published_units')::int<>1 or b->'basic_average_pct'<>'null'::jsonb then raise exception 'Bad owner aggregate';end if;end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $$ begin if public.academy_owner_dashboard_v3() is not null then raise exception 'Nonowner aggregate';end if;end $$;
rollback;

-- Current author-course recovery, optimistic concurrency, session checks and deletion.
do $$ begin
 if (select count(*) from academy_private.original_units)<>3 or exists(select 1 from academy_private.original_progress) then raise exception 'Original recovery registry or empty progress incorrect';end if;
 if has_table_privilege('authenticated','academy_private.original_progress','SELECT,INSERT,UPDATE,DELETE') or has_table_privilege('anon','academy_private.original_units','SELECT') or has_function_privilege('anon','public.academy_original_list()','EXECUTE') or has_function_privilege('anon','public.academy_original_save(text,text,integer,integer,integer)','EXECUTE') then raise exception 'Original progress permissions unsafe';end if;
end $$;
begin;
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into auth.sessions(id,user_id) values('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into academy_private.owners(user_id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$ declare r jsonb;begin
 r:=public.academy_original_save('cosmos/birth/scale','1.2',2,7,0);
 if r->>'status' is distinct from 'saved' or r#>>'{record,revision}' is distinct from '1' then raise exception 'Original initial save';end if;
 r:=public.academy_original_save('cosmos/birth/scale','1.2',3,15,1);
 if r->>'status' is distinct from 'saved' or r#>>'{record,revision}' is distinct from '2' then raise exception 'Original revision save';end if;
 r:=public.academy_original_save('cosmos/birth/scale','1.2',0,0,1);
 if r->>'status' is distinct from 'conflict' or r#>>'{record,marks}' is distinct from '15' then raise exception 'Stale write erased progress';end if;
 if jsonb_array_length(public.academy_original_list())<>1 or public.academy_original_list()->0 ? 'user_id' then raise exception 'Original list incorrect';end if;
 begin perform public.academy_original_save('cosmos/birth/scale','invalid',0,0,0);raise exception 'Unpublished version accepted';exception when invalid_parameter_value then null;end;
 begin perform public.academy_original_save('cosmos/birth/scale','1.2',8,256,2);raise exception 'Invalid marks accepted';exception when invalid_parameter_value then null;end;
 if public.academy_delete_my_account('ВИДАЛИТИ') is distinct from 'owner_protected' then raise exception 'Owner deletion not blocked';end if;
end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $$ declare r jsonb;begin
 if public.academy_original_list() is distinct from '[]'::jsonb then raise exception 'Cross-account progress read';end if;
 r:=public.academy_original_save('cosmos/birth/scale','1.2',1,1,0);
 if r->>'status' is distinct from 'saved' then raise exception 'Second account save failed';end if;
 if public.academy_delete_my_account('wrong') is distinct from 'confirmation_required' then raise exception 'Deletion confirmation missing';end if;
 if public.academy_delete_my_account('ВИДАЛИТИ') is distinct from 'deleted' then raise exception 'Synthetic account deletion failed';end if;
 begin perform public.academy_original_list();raise exception 'Deleted session remained active';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if exists(select 1 from auth.users where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') or exists(select 1 from academy_private.original_progress where user_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') or (select marks from academy_private.original_progress where user_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') is distinct from 15 then raise exception 'Deletion cascade or account isolation failed';end if;
end $$;
rollback;
select 'PASS: original course recovery, revision conflict, session, isolation and synthetic deletion' as result;


-- Synthetic CI only: verify the live/frontend rank contract after recovery.
begin;
insert into auth.users(id) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc');
insert into auth.sessions(id,user_id) values
 ('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
insert into academy_private.owners(user_id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
insert into public.academy_progress(user_id,lesson_id,stage,best_score,last_score)
select u.id,g,8,7,7 from (values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,280),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,340),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,365)
) u(id,n) cross join lateral generate_series(1,u.n) g;
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$ declare d jsonb;begin
 d:=public.academy_owner_dashboard_v2();
 if d->'rank_counts' is distinct from '{"8":1,"9":1,"10":1}'::jsonb
 or d->>'total_xp' is distinct from '9950'
 or d->>'year_finished' is distinct from '1' then
 raise exception 'Restored rank / XP contract mismatch';end if;
end $$;
rollback;
select 'PASS: restored high ranks, XP and year completion' as result;
