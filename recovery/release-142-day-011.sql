-- Reviewed candidate; no learner data. Apply to production only at release approval.
begin;
insert into academy_private.exam_keys(lesson_id,answer_key,option_counts)
values (11,ARRAY[1,2,0,3,1,2,0,3,1,2]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[])
on conflict do nothing;
do $$ begin
 if not exists(select 1 from academy_private.exam_keys where lesson_id=11 and answer_key=ARRAY[1,2,0,3,1,2,0,3,1,2]::smallint[] and option_counts=ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]) then raise exception 'Day 11 assessment contract mismatch';end if;
end $$;
commit;
