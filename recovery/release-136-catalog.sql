-- Release 136 candidate: isolated CI only until release approved.
insert into academy_private.original_units(lesson_key,version) values ('cosmos/birth/evidence','1.0') on conflict do nothing;
