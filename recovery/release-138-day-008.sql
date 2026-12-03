-- Candidate only. Existing public educational answer contract, no learner data.
insert into academy_private.exam_keys(lesson_id,answer_key,option_counts) values (8,ARRAY[1,2,0,3,1,2,0,3,1,2]::smallint[],ARRAY[4,4,4,4,4,4,4,4,4,4]::smallint[]) on conflict do nothing;
