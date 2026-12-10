-- Release 145 candidate. Read-only owner roster; no new learner records or permissions on tables.
begin;
create or replace function academy_private.owner_week_one(p_filter text,p_offset integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not academy_private.suggestion_owner() then return null;end if;
 if p_filter is null or p_filter not in ('all','eligible','week','progress','not_started') or p_offset is null or p_offset<0 then raise exception 'Invalid filter' using errcode='22023';end if;
 return (
 with learners as (
  select u.id,left(coalesce(nullif(btrim(p.display_name),''),nullif(btrim(to_jsonb(u)->'raw_user_meta_data'->>'full_name'),''),nullif(btrim(to_jsonb(u)->'raw_user_meta_data'->>'name'),''),'Учасник'),80) as display_name
  from auth.users u left join public.academy_profiles p on p.user_id=u.id
  where not exists(select 1 from academy_private.owners o where o.user_id=u.id)
 ), lesson as (
  select user_id,count(*) filter(where completed)::integer as days,array_agg(lesson_id order by lesson_id) filter(where completed) as completed_days
  from public.academy_progress where lesson_id between 1 and 7 group by user_id
 ), mission as (
  select user_id,max(score)::integer as score,min(completed_at) as recorded_at
  from public.academy_practice_results where week=1 group by user_id
 ), roster as (
  select l.id,l.display_name,coalesce(a.days,0) as days,coalesce(a.completed_days,ARRAY[]::smallint[]) as completed_days,m.score as beacon_score,m.recorded_at as beacon_recorded_at,
  case when coalesce(a.days,0)=7 and m.score is not null then 'eligible'
       when coalesce(a.days,0)=7 then 'week'
       when a.user_id is not null or m.score is not null then 'progress'
       else 'not_started' end as status
  from learners l left join lesson a on a.user_id=l.id left join mission m on m.user_id=l.id
 ), filtered as (
  select * from roster where p_filter='all' or status=p_filter
 ), page as (
  select * from filtered order by case status when 'eligible' then 0 when 'week' then 1 when 'progress' then 2 else 3 end,days desc,id limit 50 offset p_offset
 )
 select jsonb_build_object('counts',(select jsonb_build_object('all',count(*),'eligible',count(*) filter(where status='eligible'),'week',count(*) filter(where days=7),'awaiting',count(*) filter(where status='week'),'progress',count(*) filter(where status='progress'),'not_started',count(*) filter(where status='not_started'),'beacon',count(*) filter(where beacon_score is not null and days=7)) from roster),
 'total',(select count(*) from filtered),
 'rows',(select coalesce(jsonb_agg(to_jsonb(page) order by case status when 'eligible' then 0 when 'week' then 1 when 'progress' then 2 else 3 end,days desc,id),'[]'::jsonb) from page))
 );
end $$;
revoke all on function academy_private.owner_week_one(text,integer) from public,anon,authenticated;
grant execute on function academy_private.owner_week_one(text,integer) to authenticated;
create or replace function public.academy_owner_week_one(p_filter text,p_offset integer)
returns jsonb language sql stable security invoker set search_path='' as $$ select academy_private.owner_week_one(p_filter,p_offset) $$;
revoke all on function public.academy_owner_week_one(text,integer) from public,anon,authenticated;
grant execute on function public.academy_owner_week_one(text,integer) to authenticated;
commit;
