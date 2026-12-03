-- TEST ONLY. After release-135-catalog.sql on isolated recovery database.
do $$ begin
 if (select count(*) from academy_private.beyond_published_units where course_key='yale-psyc-110')<>4 or (select count(*) from academy_private.original_units)<>6 then raise exception 'Unexpected release catalog count';end if;
 if exists(select 1 from academy_private.beyond_exam_configs where enabled or jsonb_array_length(questions)>0) then raise exception 'Catalog activated a formal exam';end if;
end $$;
begin;
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into auth.sessions(id,user_id) values('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('22222222-2222-4222-8222-222222222222','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
insert into academy_private.owners(user_id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
set local role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","session_id":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
do $$ declare r jsonb;begin
 r:=public.academy_owner_dashboard_v3()->'beyond';
 if (r->>'published_units')::int is distinct from 4 then raise exception 'Dashboard missing published lectures';end if;
 r:=public.academy_original_save('cosmos/birth/big-bang','1.0',2,3,0);
 if r->>'status' is distinct from 'saved' or r#>>'{record,marks}' is distinct from '3' then raise exception 'New Cosmos cloud save';end if;
 r:=public.academy_beyond_exam_start('yale-psyc-110','midterm');
 if r->>'status' is distinct from 'unavailable' then raise exception 'Formal exam incorrectly activated';end if;
end $$;
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',true);
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
do $$ begin
 if public.academy_original_list() is distinct from '[]'::jsonb then raise exception 'Cross-account Cosmos read';end if;
 if public.academy_traffic_basic_record('beyond/yale-psyc-110/lecture-4',true) is distinct from true then raise exception 'New Yale route rejected';end if;
 if public.academy_traffic_basic_record('original/cosmos/birth/big-bang',true) is distinct from true then raise exception 'New Cosmos route rejected';end if;
end $$;
rollback;
select 'PASS: release catalog 4 Yale and 6 author lessons, closed exams, Cosmos sync, isolation and traffic' as result;
