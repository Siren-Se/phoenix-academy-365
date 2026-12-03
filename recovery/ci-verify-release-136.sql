-- Run only on isolated CI after release 135 verification.
do $$ begin if (select count(*) from academy_private.original_units)<>7 or not exists(select 1 from academy_private.original_units where lesson_key='cosmos/birth/evidence' and version='1.0') then raise exception 'Cosmos 1.3 registry';end if;end $$;
select 'PASS: Cosmos 1.3 catalog registration' as result;
