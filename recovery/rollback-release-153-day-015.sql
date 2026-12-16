-- Before any learner activity only. Do not erase learner records.
-- Once used, revert public frontend only if needed; keep key and records for queued attempts.
begin;
lock table academy_private.exam_keys in share row exclusive mode;
lock table public.academy_progress, public.academy_attempts, public.academy_notes in share row exclusive mode;
do $$ begin
 if exists(select 1 from public.academy_progress where lesson_id=15)
 or exists(select 1 from public.academy_attempts where lesson_id=15)
 or exists(select 1 from public.academy_notes where lesson_id=15)
 then raise exception 'Day 15 has learner activity; retain the key and all learner data';end if;
 if exists(select 1 from academy_private.exam_keys where lesson_id=15 and (answer_key is distinct from ARRAY[1,2,0,3,1,2,3,0,2,1]::smallint[] or option_counts is distinct from ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]))
 then raise exception 'Unknown Day 15 assessment contract';end if;
 delete from academy_private.exam_keys where lesson_id=15;
end $$;
commit;
