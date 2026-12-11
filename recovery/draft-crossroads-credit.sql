-- Crossroads candidate. Apply only after publication approval and CI rehearsal.
begin;
create table if not exists academy_private.crossroads_results (
 user_id uuid primary key references auth.users(id) on delete cascade,
 version smallint not null check(version=1),
 strategy smallint[] not null check(cardinality(strategy)=7 and array_ndims(strategy)=1 and array_lower(strategy,1)=1 and array_position(strategy,null) is null),
 first_cost integer not null check(first_cost between 0 and 50),
 planned_second integer not null check(planned_second in (0,20,45)),
 second_with_transfer integer not null check(second_with_transfer in (0,20,45)),
 completed_at timestamptz not null default now()
);
alter table academy_private.crossroads_results enable row level security;
revoke all on academy_private.crossroads_results from public,anon,authenticated;
create or replace function academy_private.crossroads_report(p_row academy_private.crossroads_results) returns jsonb
language sql stable set search_path='' as $$
select case when p_row.user_id is null then null else jsonb_build_object(
 'version',p_row.version,'completed',true,'strategy',p_row.strategy,'first_cost',p_row.first_cost,
 'planned_second',p_row.planned_second,'second_with_transfer',p_row.second_with_transfer,
 'reserve_today',60-p_row.first_cost,'reserve_with_transfer',100-p_row.first_cost-p_row.second_with_transfer,
 'reserve_without_transfer',60-p_row.first_cost,'completed_at',p_row.completed_at) end
$$;
create or replace function academy_private.crossroads_get() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=academy_private.require_learning_session(); r academy_private.crossroads_results%rowtype;
begin
 select * into r from academy_private.crossroads_results where user_id=u;
 return academy_private.crossroads_report(r);
end $$;
create or replace function academy_private.crossroads_submit(p_version smallint,p_answers smallint[],p_hidden smallint[],p_strategy smallint[],p_contingency boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=academy_private.require_learning_session(); r academy_private.crossroads_results%rowtype; first_cost int; planned int; paid int;
begin
 if p_version is distinct from 1 or p_answers is distinct from array[1,2,0,1,2,0,1]::smallint[] or p_hidden is distinct from array[1,2,0]::smallint[]
 or p_contingency is distinct from true or p_strategy is null or cardinality(p_strategy)<>7 or array_ndims(p_strategy)<>1 or array_lower(p_strategy,1)<>1 or array_position(p_strategy,null) is not null
 then raise exception 'Invalid Crossroads evidence or input' using errcode='22023'; end if;
 if exists(select 1 from unnest(p_strategy[1:6]) s(x) where x not in (0,1)) or p_strategy[7] not in (0,1,2) then raise exception 'Invalid Crossroads strategy' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 if (select count(*) from public.academy_progress where user_id=u and lesson_id between 8 and 14 and completed)<>7 then raise exception 'Seven credited lessons required' using errcode='42501'; end if;
 first_cost:=(array[20,5])[p_strategy[1]+1]+(array[3,5])[p_strategy[2]+1]+(array[2,3])[p_strategy[3]+1]+(array[2,4])[p_strategy[4]+1]+(array[3,5])[p_strategy[5]+1]+(array[5,4])[p_strategy[6]+1];
 planned:=(array[0,20,45])[p_strategy[7]+1];
 paid:=case when 100-first_cost-planned>=10 then planned else 0 end;
 if 60-first_cost<10 or 100-first_cost-paid<10 then raise exception 'Reserve violated' using errcode='22023';end if;
 insert into academy_private.crossroads_results(user_id,version,strategy,first_cost,planned_second,second_with_transfer)
 values(u,1,p_strategy,first_cost,planned,paid) on conflict(user_id) do nothing;
 select * into strict r from academy_private.crossroads_results where user_id=u;
 return academy_private.crossroads_report(r);
end $$;
create or replace function public.academy_crossroads_get() returns jsonb language sql stable security invoker set search_path='' as $$select academy_private.crossroads_get()$$;
create or replace function public.academy_crossroads_submit(p_version smallint,p_answers smallint[],p_hidden smallint[],p_strategy smallint[],p_contingency boolean) returns jsonb language sql security invoker set search_path='' as $$select academy_private.crossroads_submit(p_version,p_answers,p_hidden,p_strategy,p_contingency)$$;
revoke all on function academy_private.crossroads_report(academy_private.crossroads_results),academy_private.crossroads_get(),academy_private.crossroads_submit(smallint,smallint[],smallint[],smallint[],boolean),public.academy_crossroads_get(),public.academy_crossroads_submit(smallint,smallint[],smallint[],smallint[],boolean) from public,anon,authenticated;
grant execute on function academy_private.crossroads_get(),academy_private.crossroads_submit(smallint,smallint[],smallint[],smallint[],boolean),public.academy_crossroads_get(),public.academy_crossroads_submit(smallint,smallint[],smallint[],smallint[],boolean) to authenticated;
commit;
