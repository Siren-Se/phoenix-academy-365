-- Only for disposable rehearsal DB. Never run on production.
insert into auth.users(id) values('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
insert into auth.sessions(id,user_id) values('33333333-3333-4333-8333-333333333333','dddddddd-dddd-4ddd-8ddd-dddddddddddd');
insert into public.academy_progress(user_id,lesson_id,best_score,last_score) select 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',n,7,7 from generate_series(8,14) n;
set role authenticated;
select set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',false);
select set_config('request.jwt.claims','{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","session_id":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',false);
do $$ begin
 if public.academy_crossroads_submit(1::smallint,array[1,2,0,1,2,0,1]::smallint[],array[1,2,0]::smallint[],array[0,0,0,0,0,0,2]::smallint[],true)->>'completed' is distinct from 'true' then raise exception 'Synthetic award missing';end if;
end $$;
reset role;

-- Also exercise the v2 exam snapshot and its canonical credit in the same disposable backup.
-- Schema replay deliberately excludes the live day-1 key. Seed a synthetic publication marker.
insert into academy_private.exam_keys(lesson_id,answer_key,option_counts) values(1,array_fill(0::smallint,array[10]),array_fill(4::smallint,array[10])) on conflict(lesson_id) do nothing;
insert into academy_private.exam_v2_versions(lesson_id,version) values(1,2);
insert into academy_private.exam_v2_items(lesson_id,version,slot,variant,question_id,topic,prompt,options,correct_option_id,explanation,reviewed)
select 1,2,s,t,'backup-synthetic-'||s||'-'||t,'topic-'||s,'Synthetic backup question '||s||'/'||t,
 '[{"id":"a","text":"One"},{"id":"b","text":"Two"},{"id":"c","text":"Three"},{"id":"d","text":"Four"}]'::jsonb,'a','Synthetic only',true
from generate_series(1,10) s cross join generate_series(1,3) t;
insert into academy_private.exam_v2_rollout(lesson_id,active_version,legacy_cutoff) values(1,2,now()-interval '1 day');
set role authenticated;
do $backup$declare r jsonb; answers jsonb; a uuid; receipt jsonb;
begin
 r:=public.academy_exam_v2_start(1::smallint);
 if r->>'status' is distinct from 'open' or r->>'attempt_id' is null or jsonb_array_length(r->'questions') is distinct from 10 then raise exception 'Synthetic backup attempt did not start: %',r->>'status';end if;
 a:=(r->>'attempt_id')::uuid;
 select jsonb_object_agg(q->>'id',case when ord<=8 then 'a' else 'b' end) into answers from jsonb_array_elements(r->'questions') with ordinality x(q,ord);
 receipt:=public.academy_exam_v2_submit(a,answers);
 if receipt->>'score' is distinct from '8' then raise exception 'Synthetic backup grade missing';end if;
end $backup$;
reset role;
