-- Run only in restored synthetic DB.
do $$ begin
 if (select count(*) from academy_private.crossroads_results)<>1 or has_table_privilege('authenticated','academy_private.crossroads_results','SELECT') or has_table_privilege('anon','academy_private.crossroads_results','SELECT') then raise exception 'Restored receipt or privileges mismatch';end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',false);
select set_config('request.jwt.claims','{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","session_id":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',false);
do $$ declare r jsonb;begin
 r:=public.academy_crossroads_get();
 if r->>'completed' is distinct from 'true' or r->>'reserve_today' is distinct from '25' or r->>'reserve_with_transfer' is distinct from '20' or r->>'reserve_without_transfer' is distinct from '25' or r->'strategy' is distinct from '[0,0,0,0,0,0,2]'::jsonb then raise exception 'Restored receipt mismatch';end if;
end $$;
reset role;
select 'PASS: Crossroads synthetic logical backup restored receipt, session guard and privileges' as result;
