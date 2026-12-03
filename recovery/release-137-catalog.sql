-- Candidate: isolated replay only until approved.
insert into academy_private.original_units(lesson_key,version) values ('military-basics/classification/categories','1.0') on conflict do nothing;
insert into academy_private.original_units(lesson_key,version) values ('military-basics/classification/history','1.0') on conflict do nothing;
