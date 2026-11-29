-- PHOENIX Academy: structural recovery reference, 29 November 2026.
-- Derived from all 17 recorded migrations through release 61; not a full database backup.
-- DO NOT RUN against the live database. Requires a fresh isolated Supabase project.
-- No user records, owner assignment, assessment keys or credentials included.
-- Review and test before using. Restore private data separately.

-- 20261128192734 academy_private_learning_data
create table public.academy_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 display_name text not null default '' check (char_length(display_name)<=80),
 created_at timestamptz not null default now()
);
create table public.academy_progress (
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 lesson_id smallint not null check(lesson_id between 1 and 365),
 stage smallint not null default 1 check(stage between 1 and 8),
 best_score smallint check(best_score between 0 and 10),
 last_score smallint check(last_score between 0 and 10),
 completed boolean generated always as (coalesce(best_score>=7,false)) stored,
 updated_at timestamptz not null default now(),
 primary key(user_id,lesson_id)
);
create table public.academy_favorites (
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 lesson_id smallint not null check(lesson_id between 1 and 365),
 created_at timestamptz not null default now(),
 primary key(user_id,lesson_id)
);
create table public.academy_notes (
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 lesson_id smallint not null check(lesson_id between 1 and 365),
 reflection text not null default '' check(char_length(reflection)<=20000),
 learning_note text not null default '' check(char_length(learning_note)<=20000),
 updated_at timestamptz not null default now(),
 primary key(user_id,lesson_id)
);
create table public.academy_attempts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 lesson_id smallint not null check(lesson_id between 1 and 365),
 score smallint not null check(score between 0 and 10),
 attempted_at timestamptz not null default now()
);
create index academy_attempts_user_lesson_idx on public.academy_attempts(user_id,lesson_id,attempted_at desc);
alter table public.academy_profiles enable row level security;
revoke all on public.academy_profiles from public, anon, authenticated;
grant select, insert, update, delete on public.academy_profiles to authenticated;
create policy own_select on public.academy_profiles for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.academy_profiles for insert to authenticated with check ((select auth.uid())=user_id);
create policy own_update on public.academy_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_delete on public.academy_profiles for delete to authenticated using ((select auth.uid())=user_id);
alter table public.academy_progress enable row level security;
revoke all on public.academy_progress from public, anon, authenticated;
grant select, insert, update, delete on public.academy_progress to authenticated;
create policy own_select on public.academy_progress for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.academy_progress for insert to authenticated with check ((select auth.uid())=user_id);
create policy own_update on public.academy_progress for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_delete on public.academy_progress for delete to authenticated using ((select auth.uid())=user_id);
alter table public.academy_favorites enable row level security;
revoke all on public.academy_favorites from public, anon, authenticated;
grant select, insert, update, delete on public.academy_favorites to authenticated;
create policy own_select on public.academy_favorites for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.academy_favorites for insert to authenticated with check ((select auth.uid())=user_id);
create policy own_update on public.academy_favorites for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_delete on public.academy_favorites for delete to authenticated using ((select auth.uid())=user_id);
alter table public.academy_notes enable row level security;
revoke all on public.academy_notes from public, anon, authenticated;
grant select, insert, update, delete on public.academy_notes to authenticated;
create policy own_select on public.academy_notes for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.academy_notes for insert to authenticated with check ((select auth.uid())=user_id);
create policy own_update on public.academy_notes for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_delete on public.academy_notes for delete to authenticated using ((select auth.uid())=user_id);
alter table public.academy_attempts enable row level security;
revoke all on public.academy_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.academy_attempts to authenticated;
create policy own_select on public.academy_attempts for select to authenticated using ((select auth.uid())=user_id);
create policy own_insert on public.academy_attempts for insert to authenticated with check ((select auth.uid())=user_id);
create policy own_update on public.academy_attempts for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy own_delete on public.academy_attempts for delete to authenticated using ((select auth.uid())=user_id);
comment on table public.academy_attempts is 'Self-reported practice quiz scores. Not certified exam results.';

-- 20261128202205 academy_atomic_practice_attempt
create function public.academy_record_attempt(p_lesson smallint,p_score smallint,p_attempt uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if p_lesson not between 1 and 365 or p_score not between 0 and 10 or p_attempt is null then raise exception 'Invalid attempt'; end if;
 insert into public.academy_attempts(id,user_id,lesson_id,score) values(p_attempt,auth.uid(),p_lesson,p_score) on conflict(id) do nothing;
 if not found then return; end if;
 insert into public.academy_progress(user_id,lesson_id,stage,best_score,last_score) values(auth.uid(),p_lesson,8,p_score,p_score)
 on conflict(user_id,lesson_id) do update set stage=8,best_score=greatest(academy_progress.best_score,excluded.best_score),last_score=excluded.last_score,updated_at=now();
end $$;
revoke all on function public.academy_record_attempt(smallint,smallint,uuid) from public,anon,authenticated;
grant execute on function public.academy_record_attempt(smallint,smallint,uuid) to authenticated;

-- 20261128204424 academy_owner_aggregate_dashboard
create schema academy_private;
revoke all on schema academy_private from public,anon,authenticated;
create table academy_private.owners(user_id uuid primary key references auth.users(id) on delete cascade, granted_at timestamptz not null default now());
alter table academy_private.owners enable row level security;
revoke all on academy_private.owners from public,anon,authenticated;
-- Owner bootstrap deliberately excluded. Restore verified ownership privately.

create function academy_private.dashboard() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Europe/Kyiv')::date;
begin
 if auth.uid() is null or not exists(select 1 from academy_private.owners o where o.user_id=auth.uid()) or not exists(select 1 from auth.sessions s where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())) then return null; end if;
 return jsonb_build_object(
 'accounts',(select count(*) from auth.users),
 'new_week',(select count(*) from auth.users where (created_at at time zone 'Europe/Kyiv')::date between today-6 and today),
 'active_today',(select count(distinct user_id) from public.academy_attempts where (attempted_at at time zone 'Europe/Kyiv')::date=today),
 'active_week',(select count(distinct user_id) from public.academy_attempts where (attempted_at at time zone 'Europe/Kyiv')::date between today-6 and today),
 'attempts',(select count(*) from public.academy_attempts),
 'completions',(select count(*) from public.academy_progress where completed),
 'average_score',(select round(avg(score),2) from public.academy_attempts),
 'learners_completed',(select count(distinct user_id) from public.academy_progress where completed),
 'days',(select coalesce(jsonb_agg(jsonb_build_object('date',d,'registrations',(select count(*) from auth.users where (created_at at time zone 'Europe/Kyiv')::date=d),'active',(select count(distinct user_id) from public.academy_attempts where (attempted_at at time zone 'Europe/Kyiv')::date=d),'attempts',(select count(*) from public.academy_attempts where (attempted_at at time zone 'Europe/Kyiv')::date=d)) order by d),'[]'::jsonb) from (select today-i as d from generate_series(0,6) i) days),
 'lessons',(select coalesce(jsonb_agg(to_jsonb(l) order by l.attempts desc,l.lesson_id),'[]'::jsonb) from (select a.lesson_id,count(*) as attempts,count(distinct a.user_id) as learners,round(avg(a.score),2) as average_score,(select count(*) from public.academy_progress p where p.lesson_id=a.lesson_id and p.completed) as completions from public.academy_attempts a group by a.lesson_id) l),
 'generated_at',now());
end $$;
revoke all on function academy_private.dashboard() from public,anon,authenticated;
grant usage on schema academy_private to authenticated;
grant execute on function academy_private.dashboard() to authenticated;
create function public.academy_owner_dashboard() returns jsonb language sql stable security invoker set search_path = '' as $$ select academy_private.dashboard() $$;
revoke all on function public.academy_owner_dashboard() from public,anon,authenticated;
grant execute on function public.academy_owner_dashboard() to authenticated;

-- 20261128205022 academy_self_data_export_and_account_deletion
create function academy_private.delete_self(p_confirmation text) returns text language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid();
begin
 if caller is null or not exists(select 1 from auth.sessions s where s.user_id=caller and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())) then return 'unauthorized'; end if;
 if exists(select 1 from academy_private.owners where user_id=caller) then return 'owner_protected'; end if;
 if p_confirmation is distinct from 'ВИДАЛИТИ' then return 'confirmation_required'; end if;
 if not exists(select 1 from auth.sessions s where s.user_id=caller and s.id::text=auth.jwt()->>'session_id' and s.created_at>=now()-interval '15 minutes') then return 'reauth_required'; end if;
 delete from auth.users where id=caller;
 if not found then return 'unauthorized'; end if;
 return 'deleted';
end $$;
revoke all on function academy_private.delete_self(text) from public,anon,authenticated;
grant execute on function academy_private.delete_self(text) to authenticated;
create function public.academy_delete_my_account(p_confirmation text) returns text language sql security invoker set search_path = '' as $$ select academy_private.delete_self(p_confirmation) $$;
revoke all on function public.academy_delete_my_account(text) from public,anon,authenticated;
grant execute on function public.academy_delete_my_account(text) to authenticated;
create function public.academy_export_my_learning() returns jsonb language sql stable security invoker set search_path = '' as $$
select jsonb_build_object('exported_at',now(),
 'profiles',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.academy_profiles t where user_id=auth.uid()),
 'progress',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_progress t where user_id=auth.uid()),
 'favorites',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_favorites t where user_id=auth.uid()),
 'notes',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_notes t where user_id=auth.uid()),
 'attempts',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by attempted_at),'[]'::jsonb) from public.academy_attempts t where user_id=auth.uid()))
$$;
revoke all on function public.academy_export_my_learning() from public,anon,authenticated;
grant execute on function public.academy_export_my_learning() to authenticated;

-- 20261128205736 academy_resume_lesson_stage
create function public.academy_visit_stage(p_lesson smallint,p_stage smallint) returns void language plpgsql security invoker set search_path = '' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if p_lesson is null or p_lesson not between 1 and 365 or p_stage is null or p_stage not between 1 and 7 then raise exception 'Invalid lesson stage'; end if;
 insert into public.academy_progress(user_id,lesson_id,stage) values(auth.uid(),p_lesson,p_stage)
 on conflict(user_id,lesson_id) do update set stage=greatest(academy_progress.stage,excluded.stage),updated_at=now() where academy_progress.stage<excluded.stage;
end $$;
revoke all on function public.academy_visit_stage(smallint,smallint) from public,anon,authenticated;
grant execute on function public.academy_visit_stage(smallint,smallint) to authenticated;

-- 20261128212847 academy_topic_suggestions
create table public.academy_suggestions(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 3 and 160),
 category smallint not null check(category between 0 and 7),
 details text not null default '' check(char_length(details)<=2000),
 status text not null default 'new' check(status in ('new','review','planned','published','closed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index academy_suggestions_user_time on public.academy_suggestions(user_id,created_at desc);
create index academy_suggestions_status_time on public.academy_suggestions(status,created_at desc);
alter table public.academy_suggestions enable row level security;
revoke all on public.academy_suggestions from public,anon,authenticated;
grant select,delete on public.academy_suggestions to authenticated;
create policy suggestion_read_own on public.academy_suggestions for select to authenticated using ((select auth.uid())=user_id);
create policy suggestion_delete_own on public.academy_suggestions for delete to authenticated using ((select auth.uid())=user_id);
create function academy_private.submit_suggestion(p_id uuid,p_title text,p_category smallint,p_details text) returns text language plpgsql security definer set search_path='' as $$
declare caller uuid:=auth.uid();
begin
 if caller is null or not exists(select 1 from auth.sessions s where s.user_id=caller and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())) then return 'unauthorized'; end if;
 if p_id is null or p_title is null or char_length(btrim(p_title)) not between 3 and 160 or p_category is null or p_category not between 0 and 7 or char_length(coalesce(p_details,''))>2000 then return 'invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(caller::text,913));
 if exists(select 1 from public.academy_suggestions where id=p_id and user_id=caller) then return 'saved'; end if;
 if (select count(*) from public.academy_suggestions where user_id=caller and created_at>=now()-interval '24 hours')>=5 then return 'limit'; end if;
 insert into public.academy_suggestions(id,user_id,title,category,details) values(p_id,caller,btrim(p_title),p_category,btrim(coalesce(p_details,'')));
 return 'saved';
end $$;
create function academy_private.suggestion_owner() returns boolean language sql stable security definer set search_path='' as $$
select auth.uid() is not null and exists(select 1 from academy_private.owners where user_id=auth.uid()) and exists(select 1 from auth.sessions s where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now()))
$$;
create function academy_private.owner_suggestions(p_status text,p_offset integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not academy_private.suggestion_owner() then return null; end if;
 if p_status is null or p_status not in ('all','new','review','planned','published','closed') or p_offset is null or p_offset<0 then raise exception 'Invalid filter'; end if;
 return jsonb_build_object('counts',(select coalesce(jsonb_object_agg(status,n),'{}'::jsonb) from (select status,count(*) n from public.academy_suggestions group by status) c),
 'rows',(select coalesce(jsonb_agg(to_jsonb(t) order by created_at desc,id desc),'[]'::jsonb) from (select id,title,category,details,status,created_at,updated_at from public.academy_suggestions where p_status='all' or status=p_status order by created_at desc,id desc limit 50 offset p_offset) t));
end $$;
create function academy_private.set_suggestion_status(p_id uuid,p_status text) returns text language plpgsql security definer set search_path='' as $$
begin
 if not academy_private.suggestion_owner() then return 'unauthorized'; end if;
 if p_status is null or p_status not in ('new','review','planned','published','closed') then return 'invalid'; end if;
 update public.academy_suggestions set status=p_status,updated_at=now() where id=p_id;
 if not found then return 'not_found'; end if;return 'saved';
end $$;
revoke all on function academy_private.submit_suggestion(uuid,text,smallint,text),academy_private.suggestion_owner(),academy_private.owner_suggestions(text,integer),academy_private.set_suggestion_status(uuid,text) from public,anon,authenticated;
grant execute on function academy_private.submit_suggestion(uuid,text,smallint,text),academy_private.owner_suggestions(text,integer),academy_private.set_suggestion_status(uuid,text) to authenticated;
create function public.academy_submit_suggestion(p_id uuid,p_title text,p_category smallint,p_details text) returns text language sql security invoker set search_path='' as $$ select academy_private.submit_suggestion(p_id,p_title,p_category,p_details) $$;
create function public.academy_owner_suggestions(p_status text,p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$ select academy_private.owner_suggestions(p_status,p_offset) $$;
create function public.academy_set_suggestion_status(p_id uuid,p_status text) returns text language sql security invoker set search_path='' as $$ select academy_private.set_suggestion_status(p_id,p_status) $$;
revoke all on function public.academy_submit_suggestion(uuid,text,smallint,text),public.academy_owner_suggestions(text,integer),public.academy_set_suggestion_status(uuid,text) from public,anon,authenticated;
grant execute on function public.academy_submit_suggestion(uuid,text,smallint,text),public.academy_owner_suggestions(text,integer),public.academy_set_suggestion_status(uuid,text) to authenticated;
create or replace function public.academy_export_my_learning() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('exported_at',now(),
 'profiles',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.academy_profiles t where user_id=auth.uid()),
 'progress',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_progress t where user_id=auth.uid()),
 'favorites',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_favorites t where user_id=auth.uid()),
 'notes',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_notes t where user_id=auth.uid()),
 'attempts',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by attempted_at),'[]'::jsonb) from public.academy_attempts t where user_id=auth.uid()),
 'suggestions',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_suggestions t where user_id=auth.uid()))
$$;

-- 20261128214009 academy_expand_course_study
create table public.academy_course_study(
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 course_key text not null check(course_key ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
 unit_key text not null check(unit_key ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
 source_read boolean not null default false,
 note text not null default '' check(char_length(note)<=20000),
 updated_at timestamptz not null default now(),
 primary key(user_id,course_key,unit_key)
);
alter table public.academy_course_study enable row level security;
revoke all on public.academy_course_study from public,anon,authenticated;
grant select,insert,update,delete on public.academy_course_study to authenticated;
create policy course_study_own_select on public.academy_course_study for select to authenticated using ((select auth.uid())=user_id);
create policy course_study_own_insert on public.academy_course_study for insert to authenticated with check ((select auth.uid())=user_id);
create policy course_study_own_update on public.academy_course_study for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy course_study_own_delete on public.academy_course_study for delete to authenticated using ((select auth.uid())=user_id);
create or replace function public.academy_export_my_learning() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('exported_at',now(),
 'profiles',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.academy_profiles t where user_id=auth.uid()),
 'progress',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_progress t where user_id=auth.uid()),
 'favorites',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_favorites t where user_id=auth.uid()),
 'notes',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_notes t where user_id=auth.uid()),
 'attempts',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by attempted_at),'[]'::jsonb) from public.academy_attempts t where user_id=auth.uid()),
 'suggestions',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_suggestions t where user_id=auth.uid()),
 'course_study',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by course_key,unit_key),'[]'::jsonb) from public.academy_course_study t where user_id=auth.uid()))
$$;

-- 20261128223040 academy_owner_dashboard_multi_program
create function academy_private.dashboard_extended() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare base jsonb; extra jsonb;
begin
 base:=academy_private.dashboard();
 if base is null then return null; end if;
 with per_user as (
 select u.id, count(p.lesson_id) filter (where p.completed) as completed
 from auth.users u left join public.academy_progress p on p.user_id=u.id group by u.id
 ), xp as (
 select completed, completed*10+case when completed=365 then 100 else 0 end as points from per_user
 ), thresholds(rank,minimum) as (values (1,0),(2,50),(3,150),(4,350),(5,700),(6,1200),(7,2000),(8,3500),(9,6000),(10,10000)),
 distribution as (select (select max(rank) from thresholds where minimum<=points) as rank,count(*) as learners from xp group by 1)
 select jsonb_build_object(
 'total_xp',(select coalesce(sum(points),0) from xp),
 'rank_counts',(select coalesce(jsonb_object_agg(rank,learners),'{}'::jsonb) from distribution),
 'year_finished',(select count(*) from xp where completed=365),
 'year_started',(select count(distinct user_id) from public.academy_progress where stage>1 or best_score is not null),
 'year_unfinished',(select count(*) from public.academy_progress where not completed and (stage>1 or best_score is not null)),
 'favorites',(select count(*) from public.academy_favorites),
 'note_records',(select count(*) from public.academy_notes where reflection<>'' or learning_note<>''),
 'course_learners',(select count(distinct user_id) from public.academy_course_study where source_read or note<>''),
 'course_enrollments',(select count(distinct (user_id,course_key)) from public.academy_course_study where source_read or note<>''),
 'course_sources',(select count(*) from public.academy_course_study where source_read),
 'course_notes',(select count(*) from public.academy_course_study where note<>''),
 'course_groups',(select coalesce(jsonb_agg(to_jsonb(c) order by c.course_key),'[]'::jsonb) from (
 select course_key,count(distinct user_id) filter(where source_read or note<>'') as learners,count(*) filter(where source_read) as sources_read,count(*) filter(where note<>'') as notes
 from public.academy_course_study group by course_key) c),
 'suggestions',(select count(*) from public.academy_suggestions),
 'new_suggestions',(select count(*) from public.academy_suggestions where status='new')
 ) into extra;
 return base||extra;
end $$;
revoke all on function academy_private.dashboard_extended() from public,anon,authenticated;
grant execute on function academy_private.dashboard_extended() to authenticated;
create function public.academy_owner_dashboard_v2() returns jsonb language sql stable security invoker set search_path='' as $$ select academy_private.dashboard_extended() $$;
revoke all on function public.academy_owner_dashboard_v2() from public,anon,authenticated;
grant execute on function public.academy_owner_dashboard_v2() to authenticated;

-- 20261128223352 academy_server_scored_exams
create table academy_private.exam_keys (
 lesson_id smallint primary key check(lesson_id between 1 and 365),
 answer_key smallint[] not null check(cardinality(answer_key)=10 and array_ndims(answer_key)=1 and array_position(answer_key,null) is null),
 option_counts smallint[] not null check(cardinality(option_counts)=10 and array_ndims(option_counts)=1 and array_position(option_counts,null) is null)
);
alter table academy_private.exam_keys enable row level security;
revoke all on academy_private.exam_keys from public,anon,authenticated;
-- Assessment seed data deliberately excluded. Restore private keys separately.

create function academy_private.require_learning_session() returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from auth.sessions s where s.user_id=u and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())) then raise exception 'Active session required' using errcode='42501'; end if;
 return u;
end $$;
revoke all on function academy_private.require_learning_session() from public,anon,authenticated;
create function academy_private.submit_exam(p_lesson smallint,p_answers smallint[],p_attempt uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=academy_private.require_learning_session(); k academy_private.exam_keys%rowtype; earned smallint:=0; i int; prior public.academy_attempts%rowtype; prog public.academy_progress%rowtype;
begin
 if p_lesson is null or p_attempt is null or p_answers is null or cardinality(p_answers)<>10 or array_ndims(p_answers)<>1 or array_lower(p_answers,1)<>1 or array_position(p_answers,null) is not null then raise exception 'Invalid answers' using errcode='22023'; end if;
 select * into k from academy_private.exam_keys where lesson_id=p_lesson;
 if not found then raise exception 'Lesson not published' using errcode='22023'; end if;
 for i in 1..10 loop
  if p_answers[i]<0 or p_answers[i]>=k.option_counts[i] then raise exception 'Invalid answer option' using errcode='22023'; end if;
  if p_answers[i]=k.answer_key[i] then earned:=earned+1;end if;
 end loop;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select * into prior from public.academy_attempts where id=p_attempt;
 if found then
  if prior.user_id<>u or prior.lesson_id<>p_lesson or prior.score<>earned then raise exception 'Attempt identifier conflict' using errcode='22023'; end if;
 else
  if (select count(*) from public.academy_attempts where user_id=u and attempted_at>now()-interval '1 minute')>=20 then raise exception 'Too many attempts; retry in a minute' using errcode='22023';end if;
  insert into public.academy_attempts(id,user_id,lesson_id,score) values(p_attempt,u,p_lesson,earned);
  insert into public.academy_progress(user_id,lesson_id,stage,best_score,last_score) values(u,p_lesson,8,earned,earned)
  on conflict(user_id,lesson_id) do update set stage=8,best_score=greatest(academy_progress.best_score,excluded.best_score),last_score=excluded.last_score,updated_at=now();
 end if;
 select * into prog from public.academy_progress where user_id=u and lesson_id=p_lesson;
 return jsonb_build_object('score',earned,'best_score',prog.best_score,'last_score',prog.last_score,'completed',prog.completed,'stage',prog.stage);
end $$;
revoke all on function academy_private.submit_exam(smallint,smallint[],uuid) from public,anon,authenticated;
grant execute on function academy_private.submit_exam(smallint,smallint[],uuid) to authenticated;
create function public.academy_submit_exam(p_lesson smallint,p_answers smallint[],p_attempt uuid) returns jsonb language sql security invoker set search_path='' as $$select academy_private.submit_exam(p_lesson,p_answers,p_attempt)$$;
revoke all on function public.academy_submit_exam(smallint,smallint[],uuid) from public,anon,authenticated;
grant execute on function public.academy_submit_exam(smallint,smallint[],uuid) to authenticated;
create function academy_private.visit_stage(p_lesson smallint,p_stage smallint) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=academy_private.require_learning_session();
begin
 if p_lesson is null or p_stage is null or p_stage not between 1 and 7 or not exists(select 1 from academy_private.exam_keys where lesson_id=p_lesson) then raise exception 'Invalid lesson stage' using errcode='22023';end if;
 insert into public.academy_progress(user_id,lesson_id,stage) values(u,p_lesson,p_stage)
 on conflict(user_id,lesson_id) do update set stage=greatest(academy_progress.stage,excluded.stage),updated_at=now() where academy_progress.stage<excluded.stage;
end $$;
revoke all on function academy_private.visit_stage(smallint,smallint) from public,anon,authenticated;
grant execute on function academy_private.visit_stage(smallint,smallint) to authenticated;
create or replace function public.academy_visit_stage(p_lesson smallint,p_stage smallint) returns void language sql security invoker set search_path='' as $$select academy_private.visit_stage(p_lesson,p_stage)$$;
revoke insert,update,delete,truncate,references,trigger on public.academy_progress,public.academy_attempts from public,anon,authenticated;
revoke execute on function public.academy_record_attempt(smallint,smallint,uuid) from public,anon,authenticated;

-- 20261128232123 academy_support_reports
create table public.academy_reports (
id uuid primary key,user_id uuid not null references auth.users(id) on delete cascade,
category text not null check(category in ('content','technical','access','other')),
lesson_id smallint check(lesson_id between 1 and 365),
stage smallint check(stage between 1 and 8),
message text not null check(char_length(btrim(message)) between 10 and 2000),
status text not null default 'new' check(status in ('new','review','fixed','closed')),
reply text not null default '' check(char_length(reply)<=1000),
created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
check(stage is null or lesson_id is not null));
create index academy_reports_user_created_idx on public.academy_reports(user_id,created_at desc);
create index academy_reports_status_created_idx on public.academy_reports(status,created_at desc);
alter table public.academy_reports enable row level security;
revoke all on public.academy_reports from public,anon,authenticated;
grant select,delete on public.academy_reports to authenticated;
create policy report_read_own on public.academy_reports for select to authenticated using((select auth.uid())=user_id);
create policy report_delete_own on public.academy_reports for delete to authenticated using((select auth.uid())=user_id);
create function academy_private.submit_report(p_id uuid,p_category text,p_lesson smallint,p_stage smallint,p_message text) returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=academy_private.require_learning_session();
begin
if p_id is null or p_category is null or p_category not in ('content','technical','access','other') or p_message is null or char_length(btrim(p_message)) not between 10 and 2000 or (p_lesson is not null and p_lesson not between 1 and 365) or (p_stage is not null and (p_lesson is null or p_stage not between 1 and 8)) then return 'invalid';end if;
perform pg_advisory_xact_lock(hashtextextended(u::text,914));
if exists(select 1 from public.academy_reports where id=p_id and user_id=u and category=p_category and lesson_id is not distinct from p_lesson and stage is not distinct from p_stage and message=btrim(p_message)) then return 'saved';end if;
if exists(select 1 from public.academy_reports where id=p_id) then return 'invalid';end if;
if (select count(*) from public.academy_reports where user_id=u and created_at>=now()-interval '24 hours')>=5 then return 'limit';end if;
insert into public.academy_reports(id,user_id,category,lesson_id,stage,message) values(p_id,u,p_category,p_lesson,p_stage,btrim(p_message));return 'saved';
end $$;
create function academy_private.owner_reports(p_status text,p_offset integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
if not academy_private.suggestion_owner() then return null;end if;
if p_status is null or p_status not in ('all','new','review','fixed','closed') or p_offset is null or p_offset<0 then raise exception 'Invalid filter';end if;
return jsonb_build_object('counts',(select coalesce(jsonb_object_agg(status,n),'{}'::jsonb) from (select status,count(*) n from public.academy_reports group by status)c),'rows',(select coalesce(jsonb_agg(to_jsonb(t) order by created_at desc,id desc),'[]'::jsonb) from (select id,category,lesson_id,stage,message,status,reply,created_at,updated_at from public.academy_reports where p_status='all' or status=p_status order by created_at desc,id desc limit 30 offset p_offset)t));
end $$;
create function academy_private.resolve_report(p_id uuid,p_status text,p_reply text) returns text language plpgsql security definer set search_path='' as $$
begin
if not academy_private.suggestion_owner() then return 'unauthorized';end if;
if p_status is null or p_status not in ('new','review','fixed','closed') or char_length(coalesce(p_reply,''))>1000 then return 'invalid';end if;
update public.academy_reports set status=p_status,reply=btrim(coalesce(p_reply,'')),updated_at=now() where id=p_id;
if not found then return 'not_found';end if;return 'saved';
end $$;
revoke all on function academy_private.submit_report(uuid,text,smallint,smallint,text),academy_private.owner_reports(text,integer),academy_private.resolve_report(uuid,text,text) from public,anon,authenticated;
grant execute on function academy_private.submit_report(uuid,text,smallint,smallint,text),academy_private.owner_reports(text,integer),academy_private.resolve_report(uuid,text,text) to authenticated;
create function public.academy_submit_report(p_id uuid,p_category text,p_lesson smallint,p_stage smallint,p_message text) returns text language sql security invoker set search_path='' as $$select academy_private.submit_report(p_id,p_category,p_lesson,p_stage,p_message)$$;
create function public.academy_owner_reports(p_status text,p_offset integer) returns jsonb language sql stable security invoker set search_path='' as $$select academy_private.owner_reports(p_status,p_offset)$$;
create function public.academy_resolve_report(p_id uuid,p_status text,p_reply text) returns text language sql security invoker set search_path='' as $$select academy_private.resolve_report(p_id,p_status,p_reply)$$;
revoke all on function public.academy_submit_report(uuid,text,smallint,smallint,text),public.academy_owner_reports(text,integer),public.academy_resolve_report(uuid,text,text) from public,anon,authenticated;
grant execute on function public.academy_submit_report(uuid,text,smallint,smallint,text),public.academy_owner_reports(text,integer),public.academy_resolve_report(uuid,text,text) to authenticated;
create or replace function public.academy_export_my_learning() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('exported_at',now(),
'profiles',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.academy_profiles t where user_id=auth.uid()),
'progress',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_progress t where user_id=auth.uid()),
'favorites',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_favorites t where user_id=auth.uid()),
'notes',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_notes t where user_id=auth.uid()),
'attempts',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by attempted_at),'[]'::jsonb) from public.academy_attempts t where user_id=auth.uid()),
'suggestions',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_suggestions t where user_id=auth.uid()),
'course_study',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by course_key,unit_key),'[]'::jsonb) from public.academy_course_study t where user_id=auth.uid()),
'reports',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_reports t where user_id=auth.uid()))
$$;

-- Release 53: academy_beyond_progress_events
begin;
create table public.academy_beyond_events (
 user_id uuid not null references auth.users(id) on delete cascade,
 event_id uuid not null,
 seq bigint generated always as identity,
 course_key text not null check(course_key ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
 unit_key text not null check(unit_key ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
 kind text not null check(kind in ('translation','outline','science','lab','basic','advanced')),
 marked boolean,
 last_score smallint,
 best_score smallint,
 attempts integer,
 legacy boolean not null default false,
 primary key(user_id,event_id),
 constraint beyond_event_shape check (
 (kind in ('translation','outline','science','lab') and marked is not null and last_score is null and best_score is null and attempts is null and (not legacy or marked=true))
 or
 (kind in ('basic','advanced') and marked is null and last_score is not null and best_score is not null and attempts is not null and last_score>=0 and best_score>=last_score and best_score<=case when kind='basic' then 10 else 5 end and attempts between 1 and 100000 and (legacy or (attempts=1 and best_score=last_score)))
 )
);
create index academy_beyond_events_user_seq on public.academy_beyond_events(user_id,seq);
alter table public.academy_beyond_events enable row level security;
revoke all on public.academy_beyond_events from public, anon, authenticated;
grant select on public.academy_beyond_events to authenticated;
grant insert(user_id,event_id,course_key,unit_key,kind,marked,last_score,best_score,attempts,legacy) on public.academy_beyond_events to authenticated;
create policy beyond_events_own_select on public.academy_beyond_events for select to authenticated using ((select auth.uid())=user_id);
create policy beyond_events_own_insert on public.academy_beyond_events for insert to authenticated with check ((select auth.uid())=user_id);
create or replace function public.academy_export_my_learning() returns jsonb language sql stable set search_path to '' as $function$
select jsonb_build_object('exported_at',now(),
'profiles',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.academy_profiles t where user_id=auth.uid()),
'progress',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_progress t where user_id=auth.uid()),
'favorites',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_favorites t where user_id=auth.uid()),
'notes',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_notes t where user_id=auth.uid()),
'attempts',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by attempted_at),'[]'::jsonb) from public.academy_attempts t where user_id=auth.uid()),
'suggestions',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_suggestions t where user_id=auth.uid()),
'course_study',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by course_key,unit_key),'[]'::jsonb) from public.academy_course_study t where user_id=auth.uid()),
'beyond_events',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by seq),'[]'::jsonb) from public.academy_beyond_events t where user_id=auth.uid()),
'reports',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_reports t where user_id=auth.uid()))
$function$;
commit;

-- Release 55: academy_beyond_exam_engine (no live question banks)
begin;
-- Unpublished configurations contain no real questions or keys.
create table academy_private.beyond_exam_configs(
 course_key text not null, exam_key text not null, version integer not null default 1 check(version>0),
 enabled boolean not null default false, scope text[] not null check(cardinality(scope) between 1 and 365),
 questions jsonb not null default '[]'::jsonb check(jsonb_typeof(questions)='array' and jsonb_array_length(questions)<=100),
 pass integer not null default 70 check(pass between 1 and 100),
 primary key(course_key,exam_key,version), check(course_key ~ '^[a-z0-9][a-z0-9-]{0,119}$' and exam_key ~ '^[a-z0-9][a-z0-9-]{0,119}$')
);
create unique index beyond_exam_one_enabled on academy_private.beyond_exam_configs(course_key,exam_key) where enabled;
create table academy_private.beyond_published_units(course_key text not null,unit_key text not null,primary key(course_key,unit_key));
create table public.academy_beyond_exam_attempts(
 user_id uuid not null references auth.users(id) on delete cascade, attempt_id uuid not null default gen_random_uuid(),
 course_key text not null,exam_key text not null,version integer not null,
 started_at timestamptz not null default now(),expires_at timestamptz not null,
 submitted_at timestamptz, correct integer, total integer not null check(total between 1 and 100),
 score integer generated always as (case when correct is null then null else (correct*100)/total end) stored,
 pass_threshold integer not null check(pass_threshold between 1 and 100),
 passed boolean generated always as (coalesce(correct*100>=pass_threshold*total,false)) stored,
 primary key(user_id,attempt_id),
 foreign key(course_key,exam_key,version) references academy_private.beyond_exam_configs(course_key,exam_key,version),
 check(expires_at>started_at),check((submitted_at is null and correct is null) or (submitted_at is not null and correct between 0 and total))
);
create index beyond_exam_history_idx on public.academy_beyond_exam_attempts(user_id,course_key,exam_key,started_at desc);
alter table academy_private.beyond_exam_configs enable row level security;
alter table academy_private.beyond_published_units enable row level security;
alter table public.academy_beyond_exam_attempts enable row level security;
revoke all on academy_private.beyond_exam_configs,academy_private.beyond_published_units,public.academy_beyond_exam_attempts from public,anon,authenticated;
grant select on public.academy_beyond_exam_attempts to authenticated;
create policy beyond_exam_attempt_own_select on public.academy_beyond_exam_attempts for select to authenticated using ((select auth.uid())=user_id);
insert into academy_private.beyond_exam_configs(course_key,exam_key,scope)
values ('yale-psyc-110','midterm',array(select 'lecture-'||i from generate_series(1,12) i)),
('yale-psyc-110','final',array(select 'lecture-'||i from generate_series(1,20) i));
insert into academy_private.beyond_published_units values ('yale-psyc-110','lecture-1');
-- All privileged entry points validate the authenticated actor and live session.
create function academy_private.beyond_exam_actor() returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from auth.sessions s where s.user_id=u and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now())) then raise exception 'Authentication required' using errcode='42501'; end if;
 return u;
end $$;
create function academy_private.beyond_exam_start(p_course text,p_exam text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=academy_private.beyond_exam_actor(); c academy_private.beyond_exam_configs%rowtype; a public.academy_beyond_exam_attempts%rowtype; q jsonb; n int; last_start timestamptz;
begin
 if p_course is null or p_exam is null or length(p_course)>120 or length(p_exam)>120 then return jsonb_build_object('status','unavailable');end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||'/'||p_course||'/'||p_exam,0));
 select * into c from academy_private.beyond_exam_configs where course_key=p_course and exam_key=p_exam and enabled;
 if not found then return jsonb_build_object('status','unavailable');end if;
 if jsonb_array_length(c.questions)<1 or exists(select 1 from jsonb_array_elements(c.questions) x where jsonb_typeof(x) is distinct from 'object' or jsonb_typeof(x->'prompt') is distinct from 'string' or coalesce(length(x->>'prompt'),0) not between 1 and 4000 or case when jsonb_typeof(x->'options')='array' then jsonb_array_length(x->'options') not between 2 and 6 or exists(select 1 from jsonb_array_elements(x->'options') o where jsonb_typeof(o)<>'string' or length(o#>>'{}') not between 1 and 2000) else true end or case when (x->>'correct') ~ '^[0-5]$' and jsonb_typeof(x->'options')='array' then (x->>'correct')::int>=jsonb_array_length(x->'options') else true end) then return jsonb_build_object('status','unavailable');end if;
 if exists(select 1 from unnest(c.scope) k where not exists(select 1 from academy_private.beyond_published_units p where p.course_key=p_course and p.unit_key=k)) then return jsonb_build_object('status','materials_pending'); end if;
 select * into a from public.academy_beyond_exam_attempts where user_id=u and course_key=p_course and exam_key=p_exam and version=c.version and submitted_at is null and expires_at>now() order by started_at desc limit 1;
 if not found then
  if exists(select 1 from public.academy_beyond_exam_attempts where user_id=u and course_key=p_course and exam_key=p_exam and version=c.version and passed) then return jsonb_build_object('status','already_passed');end if;
  if p_exam='final' and exists(select 1 from academy_private.beyond_exam_configs where course_key=p_course and exam_key='midterm') and not exists(select 1 from public.academy_beyond_exam_attempts m join academy_private.beyond_exam_configs x on x.course_key=m.course_key and x.exam_key=m.exam_key and x.version=m.version and x.enabled where m.user_id=u and m.course_key=p_course and m.exam_key='midterm' and m.passed) then return jsonb_build_object('status','midterm_required');end if;
  if exists(select 1 from unnest(c.scope) k cross join unnest(array['translation','outline','science','lab','basic']) stage where not coalesce((select case when stage='basic' then true else e.marked end from public.academy_beyond_events e where e.user_id=u and e.course_key=p_course and e.unit_key=k and e.kind=stage order by e.legacy asc,e.seq desc limit 1),false)) then return jsonb_build_object('status','study_required');end if;
  select count(*),max(started_at) into n,last_start from public.academy_beyond_exam_attempts where user_id=u and course_key=p_course and exam_key=p_exam and started_at>now()-interval '7 days';
  if n>=3 then return jsonb_build_object('status','limit_reached');end if;
  if last_start>now()-interval '24 hours' then return jsonb_build_object('status','cooldown','retry_at',last_start+interval '24 hours');end if;
  insert into public.academy_beyond_exam_attempts(user_id,course_key,exam_key,version,expires_at,total,pass_threshold) values(u,p_course,p_exam,c.version,now()+interval '60 minutes',jsonb_array_length(c.questions),c.pass) returning * into a;
 end if;
 select jsonb_agg(jsonb_build_object('prompt',x->'prompt','options',x->'options') order by ord) into q from jsonb_array_elements(c.questions) with ordinality as t(x,ord);
 return jsonb_build_object('status','active','attempt_id',a.attempt_id,'expires_at',a.expires_at,'questions',q,'version',a.version);
end $$;
create function academy_private.beyond_exam_submit(p_attempt uuid,p_answers integer[]) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=academy_private.beyond_exam_actor(); a public.academy_beyond_exam_attempts%rowtype; c academy_private.beyond_exam_configs%rowtype; n int;
begin
 select * into a from public.academy_beyond_exam_attempts where user_id=u and attempt_id=p_attempt for update;
 if not found then return jsonb_build_object('status','not_found');end if;
 if a.submitted_at is not null then return jsonb_build_object('status','graded','attempt_id',a.attempt_id,'score',a.score,'correct',a.correct,'total',a.total,'passed',a.passed,'submitted_at',a.submitted_at);end if;
 if a.expires_at<=now() then return jsonb_build_object('status','expired');end if;
 select * into c from academy_private.beyond_exam_configs where course_key=a.course_key and exam_key=a.exam_key and version=a.version and enabled;
 if not found or jsonb_array_length(c.questions)<>a.total then return jsonb_build_object('status','unavailable');end if;
 if p_answers is null or array_ndims(p_answers) is distinct from 1 or array_lower(p_answers,1) is distinct from 1 or cardinality(p_answers)<>a.total or exists(select 1 from jsonb_array_elements(c.questions) with ordinality t(x,i) where p_answers[i::int] is null or p_answers[i::int]<0 or p_answers[i::int]>=jsonb_array_length(x->'options')) then return jsonb_build_object('status','invalid_answers');end if;
 select count(*) into n from jsonb_array_elements(c.questions) with ordinality t(x,i) where (x->>'correct')::int=p_answers[i::int];
 update public.academy_beyond_exam_attempts set submitted_at=now(),correct=n where user_id=u and attempt_id=p_attempt returning * into a;
 return jsonb_build_object('status','graded','attempt_id',a.attempt_id,'score',a.score,'correct',a.correct,'total',a.total,'passed',a.passed,'submitted_at',a.submitted_at);
end $$;
create function public.academy_beyond_exam_start(p_course text,p_exam text) returns jsonb language sql security invoker set search_path='' as $$ select academy_private.beyond_exam_start(p_course,p_exam) $$;
create function public.academy_beyond_exam_submit(p_attempt uuid,p_answers integer[]) returns jsonb language sql security invoker set search_path='' as $$ select academy_private.beyond_exam_submit(p_attempt,p_answers) $$;
revoke all on function academy_private.beyond_exam_actor(),academy_private.beyond_exam_start(text,text),academy_private.beyond_exam_submit(uuid,integer[]),public.academy_beyond_exam_start(text,text),public.academy_beyond_exam_submit(uuid,integer[]) from public,anon,authenticated;
grant execute on function academy_private.beyond_exam_start(text,text),academy_private.beyond_exam_submit(uuid,integer[]),public.academy_beyond_exam_start(text,text),public.academy_beyond_exam_submit(uuid,integer[]) to authenticated;
-- Preserve the existing export contract and include only caller's own history.
create or replace function public.academy_export_my_learning() returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('exported_at',now(),
'profiles',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id'),'[]'::jsonb) from public.academy_profiles t where user_id=auth.uid()),
'progress',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_progress t where user_id=auth.uid()),
'favorites',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_favorites t where user_id=auth.uid()),
'notes',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by lesson_id),'[]'::jsonb) from public.academy_notes t where user_id=auth.uid()),
'attempts',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by attempted_at),'[]'::jsonb) from public.academy_attempts t where user_id=auth.uid()),
'suggestions',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_suggestions t where user_id=auth.uid()),
'course_study',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by course_key,unit_key),'[]'::jsonb) from public.academy_course_study t where user_id=auth.uid()),
'beyond_events',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by seq),'[]'::jsonb) from public.academy_beyond_events t where user_id=auth.uid()),
'beyond_exams',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by started_at),'[]'::jsonb) from public.academy_beyond_exam_attempts t where user_id=auth.uid()),
'reports',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_reports t where user_id=auth.uid()))
$$;
commit;

-- Release 56: reachable rank thresholds, preserve XP and grants
begin;
do $rank$
declare d text;
begin
 select pg_get_functiondef('academy_private.dashboard_extended()'::regprocedure) into d;
 if position('(8,3500),(9,6000),(10,10000)' in d)=0 then raise exception 'Unexpected rank definition';end if;
 execute replace(d,'(8,3500),(9,6000),(10,10000)','(8,2800),(9,3400),(10,3750)');
end $rank$;
commit;

-- Release 57: current-version exam metadata and verified grades, no question keys
begin;
create function academy_private.beyond_exam_status() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=academy_private.beyond_exam_actor(); result jsonb;
begin
 select coalesce(jsonb_agg(jsonb_build_object(
 'course_key',c.course_key,'exam_key',c.exam_key,'version',c.version,'enabled',c.enabled,
 'scope',c.scope,'pass',c.pass,'published_count',(select count(*) from unnest(c.scope) k where exists(select 1 from academy_private.beyond_published_units p where p.course_key=c.course_key and p.unit_key=k)),
 'study_count',(select count(*) from unnest(c.scope) k where not exists(select 1 from unnest(array['translation','outline','science','lab','basic']) stage where not coalesce((select case when stage='basic' then true else e.marked end from public.academy_beyond_events e where e.user_id=u and e.course_key=c.course_key and e.unit_key=k and e.kind=stage order by e.legacy asc,e.seq desc limit 1),false))),
 'bank_ready',jsonb_array_length(c.questions)>0,
 'verified',(select jsonb_build_object('score',a.score,'passed',a.passed,'submitted_at',a.submitted_at,'attempt_id',a.attempt_id) from public.academy_beyond_exam_attempts a where a.user_id=u and a.course_key=c.course_key and a.exam_key=c.exam_key and a.version=c.version and a.submitted_at is not null order by a.passed desc,a.submitted_at desc,a.attempt_id limit 1)
 ) order by c.course_key,c.exam_key),'[]'::jsonb) into result
 from (select distinct on(course_key,exam_key) * from academy_private.beyond_exam_configs order by course_key,exam_key,enabled desc,version desc) c;
 return result;
end $$;
create function public.academy_beyond_exam_status() returns jsonb language sql stable security invoker set search_path='' as $$ select academy_private.beyond_exam_status() $$;
revoke all on function academy_private.beyond_exam_status(),public.academy_beyond_exam_status() from public,anon,authenticated;
grant execute on function academy_private.beyond_exam_status(),public.academy_beyond_exam_status() to authenticated;
commit;

-- Release 58: checked personal note and course record saves
begin;
-- Compare-and-swap for personal notes, without bypassing existing RLS.
-- Missing baseline (legacy queued operation) never silently overwrites data.
create function public.academy_save_note_checked(p_lesson smallint,p_field text,p_value text,p_base text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid:=auth.uid(); r public.academy_notes%rowtype; current_value text;
begin
 if u is null then raise exception 'Authentication required' using errcode='42501';end if;
 if p_lesson is null or p_lesson not between 1 and 365 or p_field is null or p_field not in ('reflection','learning_note') or p_value is null or length(p_value)>20000 then raise exception 'Invalid note' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||'/note/'||p_lesson,0));
 select * into r from public.academy_notes where user_id=u and lesson_id=p_lesson for update;
 current_value:=coalesce(case when p_field='reflection' then r.reflection else r.learning_note end,'');
 if current_value=p_value then return jsonb_build_object('status','saved');end if;
 if p_base is distinct from current_value then return jsonb_build_object('status','conflict','server',current_value);end if;
 insert into public.academy_notes(user_id,lesson_id,reflection,learning_note,updated_at) values(u,p_lesson,case when p_field='reflection' then p_value else '' end,case when p_field='learning_note' then p_value else '' end,now())
 on conflict(user_id,lesson_id) do update set reflection=case when p_field='reflection' then excluded.reflection else academy_notes.reflection end,learning_note=case when p_field='learning_note' then excluded.learning_note else academy_notes.learning_note end,updated_at=now()
 where (case when p_field='reflection' then academy_notes.reflection else academy_notes.learning_note end)=p_base;
 if not found then select case when p_field='reflection' then reflection else learning_note end into current_value from public.academy_notes where user_id=u and lesson_id=p_lesson;return jsonb_build_object('status','conflict','server',coalesce(current_value,''));end if;
 return jsonb_build_object('status','saved');
end $$;
create function public.academy_save_course_checked(p_course text,p_unit text,p_source boolean,p_note text,p_base_source boolean,p_base_note text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid:=auth.uid(); r public.academy_course_study%rowtype; s boolean; n text; change_source boolean;change_note boolean;
begin
 if u is null then raise exception 'Authentication required' using errcode='42501';end if;
 if p_course is null or p_unit is null or p_course !~ '^[a-z0-9][a-z0-9-]{0,119}$' or p_unit !~ '^[a-z0-9][a-z0-9-]{0,119}$' or p_source is null or p_note is null or length(p_note)>20000 then raise exception 'Invalid course record' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||'/course/'||p_course||'/'||p_unit,0));
 select * into r from public.academy_course_study where user_id=u and course_key=p_course and unit_key=p_unit for update;
 s:=coalesce(r.source_read,false);n:=coalesce(r.note,'');
 change_source:=p_base_source is distinct from p_source;change_note:=p_base_note is distinct from p_note;
 if (change_source and s is distinct from p_source and s is distinct from p_base_source) or (change_note and n is distinct from p_note and n is distinct from p_base_note) then return jsonb_build_object('status','conflict','server',jsonb_build_object('source_read',s,'note',n));end if;
 if not change_source and not change_note then return jsonb_build_object('status','saved','record',jsonb_build_object('source_read',s,'note',n));end if;
 insert into public.academy_course_study(user_id,course_key,unit_key,source_read,note,updated_at) values(u,p_course,p_unit,case when change_source then p_source else s end,case when change_note then p_note else n end,now())
 on conflict(user_id,course_key,unit_key) do update set source_read=case when change_source then excluded.source_read else academy_course_study.source_read end,note=case when change_note then excluded.note else academy_course_study.note end,updated_at=now()
 where (not change_source or academy_course_study.source_read in (p_source,p_base_source)) and (not change_note or academy_course_study.note in (p_note,p_base_note)) returning * into r;
 if not found then select * into r from public.academy_course_study where user_id=u and course_key=p_course and unit_key=p_unit;return jsonb_build_object('status','conflict','server',jsonb_build_object('source_read',coalesce(r.source_read,false),'note',coalesce(r.note,'')));end if;
 return jsonb_build_object('status','saved','record',jsonb_build_object('source_read',r.source_read,'note',r.note));
end $$;
revoke all on function public.academy_save_note_checked(smallint,text,text,text),public.academy_save_course_checked(text,text,boolean,text,boolean,text) from public,anon,authenticated;
grant execute on function public.academy_save_note_checked(smallint,text,text,text),public.academy_save_course_checked(text,text,boolean,text,boolean,text) to authenticated;
commit;

-- Release 60: variable self-reported practice totals
begin;
alter table public.academy_beyond_events add column score_total smallint;
alter table public.academy_beyond_events drop constraint beyond_event_shape;
alter table public.academy_beyond_events add constraint beyond_event_shape check (
 (kind in ('translation','outline','science','lab') and marked is not null and last_score is null and best_score is null and attempts is null and score_total is null and (not legacy or marked=true))
 or (kind in ('basic','advanced') and marked is null and last_score is not null and best_score is not null and attempts is not null and last_score>=0 and best_score>=last_score
 and coalesce(score_total,case when kind='basic' then 10 else 5 end) between 1 and 100
 and best_score<=coalesce(score_total,case when kind='basic' then 10 else 5 end)
 and attempts between 1 and 100000 and (legacy or (attempts=1 and best_score=last_score)))
);
grant insert(score_total) on public.academy_beyond_events to authenticated;
comment on column public.academy_beyond_events.score_total is 'Maximum points for a self-reported practice format. NULL preserves legacy basic 10 and advanced 5. Not a verified exam grade.';
commit;

-- Release 61: owner-only aggregate course statistics
begin;
create function academy_private.dashboard_beyond() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare base jsonb; extra jsonb;
begin
 base:=academy_private.dashboard_extended();
 if base is null then return null;end if;
 with published as (select course_key,unit_key from academy_private.beyond_published_units),
 events as (select e.* from public.academy_beyond_events e join published p using(course_key,unit_key)),
 marks as (select distinct on(user_id,course_key,unit_key,kind) user_id,course_key,unit_key,kind,marked from events where kind in ('translation','outline','science','lab') order by user_id,course_key,unit_key,kind,legacy asc,seq desc),
 practice as (select * from events where kind in ('basic','advanced')),
 people_units as (select user_id,course_key,unit_key from marks where marked union select user_id,course_key,unit_key from practice),
 stages as (select user_id,course_key,unit_key,kind from marks where marked union select user_id,course_key,unit_key,'basic' from practice where kind='basic'),
 completed as (select user_id,course_key,unit_key from stages group by 1,2,3 having count(*)=5),
 exams as (select a.* from public.academy_beyond_exam_attempts a join academy_private.beyond_exam_configs c using(course_key,exam_key,version)),
 course_keys as (select course_key from published union select course_key from academy_private.beyond_exam_configs),
 participants as (select user_id,course_key from people_units union select s.user_id,s.course_key from public.academy_course_study s join course_keys c using(course_key) where s.source_read or s.note<>'' union select user_id,course_key from exams),
 latest_practice as (select distinct on(user_id,course_key,unit_key,kind) user_id,course_key,unit_key,kind,last_score,coalesce(score_total,case when kind='basic' then 10 else 5 end) as total from practice order by user_id,course_key,unit_key,kind,legacy asc,seq desc),
 practice_users as (select user_id,avg(last_score*100.0/total) as pct from latest_practice where kind='basic' group by user_id),
 unit_stats as (select p.course_key,p.unit_key,
 (select count(*) from people_units x where x.course_key=p.course_key and x.unit_key=p.unit_key) learners,
 (select count(*) from completed x where x.course_key=p.course_key and x.unit_key=p.unit_key) completed,
 (select count(*) from stages x where x.course_key=p.course_key and x.unit_key=p.unit_key) stages,
 (select coalesce(sum(attempts),0) from practice x where x.course_key=p.course_key and x.unit_key=p.unit_key) practice_attempts,
 (select case when count(*)>=5 then round(avg(last_score*100.0/total),1) else null end from latest_practice x where x.course_key=p.course_key and x.unit_key=p.unit_key and x.kind='basic') basic_average_pct
 from published p),
 course_stats as (select c.course_key,
 (select count(*) from published p where p.course_key=c.course_key) published_units,
 (select count(*) from participants x where x.course_key=c.course_key) learners,
 (select count(*) from completed x where x.course_key=c.course_key) completed_units,
 (select count(*) from stages x where x.course_key=c.course_key) completed_stages,
 (select coalesce(sum(attempts),0) from practice x where x.course_key=c.course_key) practice_attempts,
 (select count(*) from exams x where x.course_key=c.course_key) exam_started,
 (select count(*) from exams x where x.course_key=c.course_key and x.submitted_at is not null) exam_submitted,
 (select count(*) from exams x where x.course_key=c.course_key and x.passed) exam_passed
 from course_keys c)
 select jsonb_build_object(
 'learners',(select count(distinct user_id) from participants),
 'enrollments',(select count(*) from participants),
 'published_units',(select count(*) from published),
 'completed_units',(select count(*) from completed),
 'completed_stages',(select count(*) from stages),
 'stage_counts',(select coalesce(jsonb_object_agg(kind,n),'{}'::jsonb) from (select kind,count(*) n from stages group by kind) s),
 'practice_attempts',(select coalesce(sum(attempts),0) from practice),
 'practice_learners',(select count(distinct user_id) from practice),
 'basic_average_pct',(select case when count(*)>=5 then round(avg(pct),1) else null end from practice_users),
 'exam_started',(select count(*) from exams),
 'exam_submitted',(select count(*) from exams where submitted_at is not null),
 'exam_passed',(select count(*) from exams where passed),
 'exam_expired',(select count(*) from exams where submitted_at is null and expires_at<=now()),
 'exam_enabled',(select count(*) from academy_private.beyond_exam_configs where enabled),
 'courses',(select coalesce(jsonb_agg(to_jsonb(c) order by course_key),'[]'::jsonb) from course_stats c),
 'units',(select coalesce(jsonb_agg(to_jsonb(u) order by learners desc,course_key,unit_key),'[]'::jsonb) from unit_stats u)
 ) into extra;
 return base||jsonb_build_object('beyond',extra);
end $$;
create function public.academy_owner_dashboard_v3() returns jsonb language sql stable security invoker set search_path='' as $$ select academy_private.dashboard_beyond() $$;
revoke all on function academy_private.dashboard_beyond(),public.academy_owner_dashboard_v3() from public,anon,authenticated;
grant execute on function academy_private.dashboard_beyond(),public.academy_owner_dashboard_v3() to authenticated;
commit;

-- Recovery checkpoint after frontend 87. Schema only; published keys are public catalog metadata.
begin;
create index if not exists beyond_exam_config_fk_idx on public.academy_beyond_exam_attempts(course_key,exam_key,version);
create table academy_private.original_units (
 lesson_key text not null check(lesson_key ~ '^[a-z0-9-]{1,80}/[a-z0-9-]{1,80}/[a-z0-9-]{1,80}$'),
 version text not null check(version ~ '^[a-zA-Z0-9.-]{1,30}$'),
 primary key(lesson_key,version)
);
create table academy_private.original_progress (
 user_id uuid not null references auth.users(id) on delete cascade,
 lesson_key text not null,
 version text not null,
 stage smallint not null check(stage between 0 and 7),
 marks smallint not null check(marks between 0 and 255),
 revision integer not null check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(user_id,lesson_key,version),
 foreign key(lesson_key,version) references academy_private.original_units(lesson_key,version)
);
create index original_progress_unit_idx on academy_private.original_progress(lesson_key,version);
alter table academy_private.original_units enable row level security;
alter table academy_private.original_progress enable row level security;
revoke all on academy_private.original_units,academy_private.original_progress from public,anon,authenticated;
insert into academy_private.original_units(lesson_key,version) values
 ('cosmos/birth/scale','1.2'),('yoga/history/intro','1.0'),('military-basics/classification/intro','1.0');
CREATE OR REPLACE FUNCTION academy_private.original_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=academy_private.require_learning_session(); result jsonb;
begin
 select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by t.lesson_key,t.version),'[]'::jsonb) into result from academy_private.original_progress t where t.user_id=u;
 return result;
end $function$;
CREATE OR REPLACE FUNCTION academy_private.original_save(p_key text, p_version text, p_stage integer, p_marks integer, p_expected integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=academy_private.require_learning_session(); row_value academy_private.original_progress%rowtype; changed boolean:=false;
begin
 if p_key is null or p_version is null or p_stage is null or p_marks is null or p_expected is null or p_stage not between 0 and 7 or p_marks not between 0 and 255 or p_expected<0 or p_expected>=2147483647 or not exists(select 1 from academy_private.original_units t where t.lesson_key=p_key and t.version=p_version) then raise exception 'Invalid published lesson or progress' using errcode='22023'; end if;
 if p_expected=0 then
  insert into academy_private.original_progress(user_id,lesson_key,version,stage,marks,revision) values(u,p_key,p_version,p_stage,p_marks,1)
  on conflict(user_id,lesson_key,version) do nothing returning * into row_value;
  changed:=found;
 else
  update academy_private.original_progress t set stage=p_stage,marks=p_marks,revision=t.revision+1,updated_at=now()
   where t.user_id=u and t.lesson_key=p_key and t.version=p_version and t.revision=p_expected returning * into row_value;
  changed:=found;
 end if;
 if not changed then select * into row_value from academy_private.original_progress t where t.user_id=u and t.lesson_key=p_key and t.version=p_version; end if;
 return jsonb_build_object('status',case when changed then 'saved' else 'conflict' end,'record',case when row_value.user_id is null then null else to_jsonb(row_value)-'user_id' end);
end $function$;
CREATE OR REPLACE FUNCTION public.academy_original_list()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$select academy_private.original_list()$function$;
CREATE OR REPLACE FUNCTION public.academy_original_save(p_key text, p_version text, p_stage integer, p_marks integer, p_expected integer)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$select academy_private.original_save(p_key,p_version,p_stage,p_marks,p_expected)$function$;
revoke all on function academy_private.original_list(),academy_private.original_save(text,text,integer,integer,integer),public.academy_original_list(),public.academy_original_save(text,text,integer,integer,integer) from public,anon,authenticated;
grant execute on function academy_private.original_list(),academy_private.original_save(text,text,integer,integer,integer),public.academy_original_list(),public.academy_original_save(text,text,integer,integer,integer) to authenticated;
commit;
