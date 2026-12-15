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

-- Validate the restored v2 attempt and linked grade, without returning answer keys to the role.
do $backup$begin
 if (select count(*) from academy_private.exam_v2_attempts)<>1 or (select count(*) from academy_private.exam_v2_items)<>30 then raise exception 'Restored exam data missing';end if;
 if has_table_privilege('authenticated','academy_private.exam_v2_attempts','SELECT') or has_table_privilege('authenticated','academy_private.exam_v2_items','SELECT') or has_function_privilege('anon','public.academy_exam_v2_history()','EXECUTE') then raise exception 'Restored exam privileges unsafe';end if;
end $backup$;
set role authenticated;
do $backup$declare r jsonb; a uuid;
begin
 r:=public.academy_exam_v2_history()->'latest'->0;a:=(r->>'attempt_id')::uuid;
 if r->>'score' is distinct from '8' or r->>'completed' is distinct from 'true' or jsonb_array_length(r->'topics_to_review')<>2 then raise exception 'Restored exam receipt mismatch';end if;
 if (select count(*) from public.academy_attempts where id=a and score=8)<>1 or (select best_score from public.academy_progress where lesson_id=1) is distinct from 8 then raise exception 'Restored canonical progress mismatch';end if;
 if public.academy_export_my_learning()->'academy_exam_v2_attempts'->0->>'attempt_id' is distinct from a::text then raise exception 'Restored export mismatch';end if;
 if public.academy_exam_v2_submit(a,'{}'::jsonb)->>'score' is distinct from '8' then raise exception 'Restored idempotence mismatch';end if;
end $backup$;
reset role;
select 'PASS: restored synthetic exam v2 grade, ownership, export and idempotence' as result;
