-- Reviewed candidate; no learner data. Apply to production only at release approval.
begin;
insert into academy_private.exam_keys(lesson_id,answer_key,option_counts)
values (9,ARRAY[2,0,3,1,2,3,0,1,3,0]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[])
on conflict do nothing;
do $$ begin
 if not exists(select 1 from academy_private.exam_keys where lesson_id=9 and answer_key=ARRAY[2,0,3,1,2,3,0,1,3,0]::smallint[] and option_counts=ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]) then raise exception 'Day 9 assessment contract mismatch';end if;
end $$;
commit;
