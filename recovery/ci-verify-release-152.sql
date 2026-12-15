do $$
begin
 if (select count(*) from academy_private.beyond_published_units where course_key='yale-psyc-110') <> 8 then
  raise exception 'Expected eight published Yale lectures';
 end if;
 if exists(select 1 from generate_series(1,8) n where not exists(select 1 from academy_private.beyond_published_units u where u.course_key='yale-psyc-110' and u.unit_key='lecture-'||n::text)) then
  raise exception 'Incomplete Yale catalog';
 end if;
 if not (select relrowsecurity from pg_class where oid='academy_private.beyond_published_units'::regclass) then raise exception 'RLS disabled'; end if;
 if has_table_privilege('anon','academy_private.beyond_published_units','SELECT') or has_table_privilege('authenticated','academy_private.beyond_published_units','INSERT') then raise exception 'Unexpected catalog privilege'; end if;
end $$;
select 'PASS: eight Yale lectures, idempotent replay, unchanged catalog access' as result;
