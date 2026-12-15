-- Release 152 draft: publish only Yale PSYC 110 lecture 8 in existing private catalog.
-- Apply only alongside approved frontend release. No user records or privileges changed.
begin;
insert into academy_private.beyond_published_units(course_key,unit_key)
values ('yale-psyc-110','lecture-8')
on conflict (course_key,unit_key) do nothing;
commit;
