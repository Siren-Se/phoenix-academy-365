-- Release 135 candidate. Apply ONLY to isolated rehearsal now.
-- Production activation requires verified private backup, all checks and explicit release approval.
-- Curriculum metadata only; no account, grade, assessment key or exam activation changes.
begin;
insert into academy_private.beyond_published_units(course_key,unit_key) values
 ('yale-psyc-110','lecture-2'),('yale-psyc-110','lecture-3'),('yale-psyc-110','lecture-4')
on conflict do nothing;
insert into academy_private.original_units(lesson_key,version) values
 ('cosmos/birth/big-bang','1.0')
on conflict do nothing;
do $$ begin
 if (select count(*) from academy_private.beyond_published_units where course_key='yale-psyc-110' and unit_key in ('lecture-1','lecture-2','lecture-3','lecture-4'))<>4 then raise exception 'Missing published Yale units';end if;
 if not exists(select 1 from academy_private.original_units where lesson_key='cosmos/birth/big-bang' and version='1.0') then raise exception 'Missing Cosmos candidate';end if;
end $$;
commit;
