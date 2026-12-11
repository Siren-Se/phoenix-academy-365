-- Synthetic accounts only. Rollback removes all rehearsal rows.
do $$ begin
 if has_table_privilege('anon','academy_private.crossroads_results','SELECT') or has_table_privilege('authenticated','academy_private.crossroads_results','SELECT') or has_table_privilege('authenticated','academy_private.crossroads_results','INSERT') or has_table_privilege('authenticated','academy_private.crossroads_results','UPDATE') then raise exception 'Unsafe direct access';end if;
 if has_function_privilege('anon','public.academy_crossroads_get()','EXECUTE') or has_function_privilege('anon','public.academy_crossroads_submit(smallint,smallint[],smallint[],smallint[],boolean)','EXECUTE') then raise exception 'Anonymous RPC';end if;
end $$;
begin;
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into auth.sessions(id,user_id) values('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into public.academy_progress(user_id,lesson_id,best_score,last_score) select 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',n,7,7 from generate_series(8,13) n;
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$ begin
 if public.academy_crossroads_get() is not null then raise exception 'Premature credit';end if;
 begin perform public.academy_crossroads_submit(1::smallint,array[1,2,0,1,2,0,1]::smallint[],array[1,2,0]::smallint[],array[0,0,0,0,0,0,2]::smallint[],true);raise exception 'Six days accepted';exception when insufficient_privilege then null;end;
end $$;
reset role;
insert into public.academy_progress(user_id,lesson_id,best_score,last_score) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',14,7,7);
set local role authenticated;
do $$ declare r jsonb; a smallint[]:=array[1,2,0,1,2,0,1]; h smallint[]:=array[1,2,0]; st smallint[]:=array[0,0,0,0,0,0,2]; n int; k int; i int; x smallint[]; accepted boolean; valid_count int:=0;
begin
 begin perform public.academy_crossroads_submit(2::smallint,a,h,st,true);raise exception 'Wrong version accepted';exception when invalid_parameter_value then null;end;
 begin perform public.academy_crossroads_submit(1::smallint,array[0,2,0,1,2,0,1]::smallint[],h,st,true);raise exception 'Wrong evidence accepted';exception when invalid_parameter_value then null;end;
 begin perform public.academy_crossroads_submit(1::smallint,a,array[1,2,1]::smallint[],st,true);raise exception 'Wrong document accepted';exception when invalid_parameter_value then null;end;
 begin perform public.academy_crossroads_submit(1::smallint,a,h,st,false);raise exception 'Missing contingency accepted';exception when invalid_parameter_value then null;end;
 begin perform public.academy_crossroads_submit(1::smallint,a,h,array[null,0,0,0,0,0,2]::smallint[],true);raise exception 'Null strategy accepted';exception when invalid_parameter_value then null;end;
 r:=public.academy_crossroads_submit(1::smallint,a,h,st,true);
 if r->>'completed' is distinct from 'true' or r->>'reserve_today' is distinct from '25' or r->>'reserve_with_transfer' is distinct from '20' or r->>'reserve_without_transfer' is distinct from '25' or r->>'second_with_transfer' is distinct from '45' then raise exception 'Server arithmetic';end if;
 if public.academy_crossroads_get() is distinct from r then raise exception 'Receipt mismatch';end if;
 for n in 0..2186 loop
  k:=n;x:=array[]::smallint[];
  for i in 1..7 loop x:=array_append(x,(k%3)::smallint);k:=k/3;end loop;
  accepted:=true;
  begin
   if public.academy_crossroads_submit(1::smallint,a,h,x,true) is distinct from r then raise exception 'First award overwritten';end if;
  exception when invalid_parameter_value then accepted:=false;end;
  if accepted is distinct from (not (2=any(x[1:6]))) then raise exception 'Strategy contract mismatch %',n;end if;
  if accepted then valid_count:=valid_count+1;end if;
 end loop;
 if valid_count<>192 then raise exception 'Expected 192 valid strategies';end if;
end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $$ begin if public.academy_crossroads_get() is not null then raise exception 'Cross-account receipt';end if;end $$;
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$ begin begin perform public.academy_crossroads_get();raise exception 'Wrong session accepted';exception when insufficient_privilege then null;end;end $$;
reset role;
delete from auth.users where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
do $$ begin if exists(select 1 from academy_private.crossroads_results) then raise exception 'Account deletion did not cascade';end if;end $$;
rollback;
select 'PASS: Crossroads session gate, seven lessons, 2187 strategies, first receipt, access control and cascade' as result;
