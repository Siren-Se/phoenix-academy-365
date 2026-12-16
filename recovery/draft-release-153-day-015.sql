-- Reviewed candidate only. Apply after release approval; contains no learner data.
begin;
insert into academy_private.exam_keys(lesson_id,answer_key,option_counts)
values (15,ARRAY[1,2,0,3,1,2,3,0,2,1]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[])
on conflict do nothing;
do $$ begin
 if not exists(select 1 from academy_private.exam_keys where lesson_id=15 and answer_key=ARRAY[1,2,0,3,1,2,3,0,2,1]::smallint[] and option_counts=ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]) then raise exception 'Day 15 assessment contract mismatch';end if;
end $$;
commit;
