-- PHOENIX Academy: structural recovery reference, 29 November 2026.
-- Derived from recorded migrations, including release 53 Beyond progress; not a full database backup.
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
