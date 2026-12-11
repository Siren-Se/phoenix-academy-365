-- Only for disposable rehearsal DB. Never run on production.
insert into auth.users(id) values('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
insert into auth.sessions(id,user_id) values('33333333-3333-4333-8333-333333333333','dddddddd-dddd-4ddd-8ddd-dddddddddddd');
insert into public.academy_progress(user_id,lesson_id,best_score,last_score) select 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',n,7,7 from generate_series(8,14) n;
set role authenticated;
select set_config('request.jwt.claim.sub','dddddddd-dddd-4ddd-8ddd-dddddddddddd',false);
select set_config('request.jwt.claims','{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","session_id":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',false);
do $$ begin
 if public.academy_crossroads_submit(1::smallint,array[1,2,0,1,2,0,1]::smallint[],array[1,2,0]::smallint[],array[0,0,0,0,0,0,2]::smallint[],true)->>'completed' is distinct from 'true' then raise exception 'Synthetic award missing';end if;
end $$;
reset role;
