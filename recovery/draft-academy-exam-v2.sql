-- DRAFT ONLY · Academy 365 exam v2. Not applied to production.
-- Contains no question keys or participant data. Test in isolated PostgreSQL/Supabase first.
-- Rollout table is intentionally empty. No active lessons or credit cutovers.
begin;
create table academy_private.exam_v2_versions (
 lesson_id smallint not null check (lesson_id between 1 and 365),
 version integer not null check(version>=2),
 primary key(lesson_id,version)
);
create table academy_private.exam_v2_items (
 lesson_id smallint not null, version integer not null,
 slot smallint not null check(slot between 1 and 10),
 variant smallint not null check(variant between 1 and 3),
 question_id text not null check(length(question_id) between 1 and 80),
 topic text not null check(length(topic) between 1 and 200),
 prompt text not null check(length(prompt) between 1 and 4000),
 options jsonb not null,
 correct_option_id text not null,
 explanation text not null,
 reviewed boolean not null default false,
 primary key(lesson_id,version,slot,variant),
 unique(lesson_id,version,question_id),
 foreign key(lesson_id,version) references academy_private.exam_v2_versions(lesson_id,version),
 check(jsonb_typeof(options)='array' and jsonb_array_length(options)=4),
 check(options @> jsonb_build_array(jsonb_build_object('id',correct_option_id)))
);
create table academy_private.exam_v2_rollout (
 lesson_id smallint primary key check(lesson_id between 1 and 365),
 active_version integer,
 legacy_cutoff timestamptz,
 foreign key(lesson_id,active_version) references academy_private.exam_v2_versions(lesson_id,version),
 check(active_version is null or legacy_cutoff is not null)
);
create table academy_private.exam_v2_attempts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 lesson_id smallint not null, version integer not null,
 started_at timestamptz not null default now(), expires_at timestamptz not null,
 questions jsonb not null check(jsonb_typeof(questions)='array' and jsonb_array_length(questions)=10),
 key_map jsonb not null check(jsonb_typeof(key_map)='object'),
 submitted_at timestamptz, score smallint check(score between 0 and 10), receipt jsonb,
 foreign key(lesson_id,version) references academy_private.exam_v2_versions(lesson_id,version),
 check(expires_at>started_at),
 check((submitted_at is null and score is null and receipt is null) or (submitted_at is not null and score is not null and receipt is not null))
);
create index exam_v2_user_lesson_idx on academy_private.exam_v2_attempts(user_id,lesson_id,started_at desc);
alter table academy_private.exam_v2_versions enable row level security;
alter table academy_private.exam_v2_items enable row level security;
alter table academy_private.exam_v2_rollout enable row level security;
alter table academy_private.exam_v2_attempts enable row level security;
revoke all on academy_private.exam_v2_versions,academy_private.exam_v2_items,academy_private.exam_v2_rollout,academy_private.exam_v2_attempts from public,anon,authenticated;

-- One readiness predicate for cutover validation, status and starting an exam.
-- Private only: never expose bank contents or counts to the browser.
create function academy_private.exam_v2_ready(p_lesson smallint,v integer) returns boolean
language plpgsql stable security invoker set search_path='' as $ready$
begin
 if v is null then return false;end if;
  if not exists(select 1 from academy_private.exam_keys where lesson_id=p_lesson) then return false; end if;
  -- Fail closed unless exactly three reviewed alternatives exist for every slot.
  if (select count(*) from academy_private.exam_v2_items where lesson_id=p_lesson and version=v and reviewed)<>30 then return false; end if;
  if exists(select 1 from academy_private.exam_v2_items i where i.lesson_id=p_lesson and i.version=v and (
   exists(select 1 from jsonb_array_elements(i.options) o where jsonb_typeof(o)<>'object' or jsonb_typeof(o->'id') is distinct from 'string' or jsonb_typeof(o->'text') is distinct from 'string' or btrim(o->>'id')='' or btrim(o->>'text')='' or length(o->>'id')>80 or length(o->>'text')>4000)
   or (select count(distinct o->>'id') from jsonb_array_elements(i.options) o)<>4
   or (select count(distinct o->>'text') from jsonb_array_elements(i.options) o)<>4)) then return false; end if;

 return true;
end $ready$;
revoke all on function academy_private.exam_v2_ready(smallint,integer) from public,anon,authenticated;

-- Reject a scheduled cutover to a missing or unreviewed bank. A NULL active
-- version with a previous cutoff is an explicit pause, not a legacy reopening.
create function academy_private.exam_v2_guard_rollout() returns trigger
language plpgsql security invoker set search_path='' as $guard$
begin
 if new.active_version is not null and not academy_private.exam_v2_ready(new.lesson_id,new.active_version) then
  raise exception 'Exam bank is not ready for cutover' using errcode='22023';
 end if;
 return new;
end $guard$;
revoke all on function academy_private.exam_v2_guard_rollout() from public,anon,authenticated;
create trigger exam_v2_rollout_ready before insert or update on academy_private.exam_v2_rollout
 for each row execute function academy_private.exam_v2_guard_rollout();

-- Read-only routing decision for the current account. An existing unexpired
-- attempt can resume during a pause; an unavailable active bank cannot reopen v1.
create function academy_private.exam_v2_status(p_lesson smallint) returns jsonb
language plpgsql stable security definer set search_path='' as $status$
declare u uuid:=academy_private.require_learning_session(); v integer; cutoff timestamptz;
begin
 if p_lesson is null or p_lesson not between 1 and 365 then raise exception 'Invalid lesson' using errcode='22023';end if;
 if not exists(select 1 from academy_private.exam_keys where lesson_id=p_lesson) then
  return jsonb_build_object('mode','unavailable','lesson_id',p_lesson,'version',null);
 end if;
 select version into v from academy_private.exam_v2_attempts where user_id=u and lesson_id=p_lesson and submitted_at is null and expires_at>now() order by started_at desc,id desc limit 1;
 if v is not null then return jsonb_build_object('mode','v2','lesson_id',p_lesson,'version',v);end if;
 select active_version,legacy_cutoff into v,cutoff from academy_private.exam_v2_rollout where lesson_id=p_lesson;
 if cutoff is null or cutoff>now() then return jsonb_build_object('mode','legacy','lesson_id',p_lesson,'version',null);end if;
 if academy_private.exam_v2_ready(p_lesson,v) then return jsonb_build_object('mode','v2','lesson_id',p_lesson,'version',v);end if;
 return jsonb_build_object('mode','paused','lesson_id',p_lesson,'version',null);
end $status$;
create function public.academy_exam_v2_status(p_lesson smallint) returns jsonb
language sql stable security invoker set search_path='' as $status_wrapper$select academy_private.exam_v2_status(p_lesson)$status_wrapper$;
revoke all on function academy_private.exam_v2_status(smallint),public.academy_exam_v2_status(smallint) from public,anon,authenticated;
grant execute on function academy_private.exam_v2_status(smallint),public.academy_exam_v2_status(smallint) to authenticated;

create function academy_private.exam_v2_start(p_lesson smallint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=academy_private.require_learning_session(); v integer; a academy_private.exam_v2_attempts%rowtype; qs jsonb; keys jsonb;
begin
 if p_lesson is null or p_lesson not between 1 and 365 then raise exception 'Invalid lesson' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 -- Resume an unexpired attempt even if version availability changed; keys are frozen.
 select * into a from academy_private.exam_v2_attempts where user_id=u and lesson_id=p_lesson and submitted_at is null and expires_at>now() order by started_at desc limit 1;
 if not found then
  select active_version into v from academy_private.exam_v2_rollout where lesson_id=p_lesson and legacy_cutoff<=now();
  if v is null then return jsonb_build_object('status','unavailable'); end if;
  if not academy_private.exam_v2_ready(p_lesson,v) then return jsonb_build_object('status','unavailable');end if;
  -- Proposed limit for pilot: at most five newly started attempts/lesson/24h.
  if (select count(*) from academy_private.exam_v2_attempts where user_id=u and lesson_id=p_lesson and started_at>now()-interval '24 hours')>=5 then return jsonb_build_object('status','retry_later'); end if;
  with picked as (
    select distinct on(slot) slot,question_id,prompt,options,correct_option_id,topic
    from academy_private.exam_v2_items where lesson_id=p_lesson and version=v and reviewed order by slot,random()
  ), shuffled as (
    select question_id,prompt,correct_option_id,topic,
      (select jsonb_agg(jsonb_build_object('id',o->>'id','text',o->>'text') order by random()) from jsonb_array_elements(options) o) as opts
    from picked
  )
  select jsonb_agg(jsonb_build_object('id',question_id,'prompt',prompt,'options',opts) order by random()),
   jsonb_object_agg(question_id,jsonb_build_object('correct',correct_option_id,'topic',topic))
  into qs,keys from shuffled;
  if qs is null or jsonb_array_length(qs)<>10 then return jsonb_build_object('status','unavailable'); end if;
  insert into academy_private.exam_v2_attempts(user_id,lesson_id,version,expires_at,questions,key_map)
    values(u,p_lesson,v,now()+interval '24 hours',qs,keys) returning * into a;
 end if;
 return jsonb_build_object('status','open','attempt_id',a.id,'lesson_id',a.lesson_id,'version',a.version,'expires_at',a.expires_at,'questions',a.questions);
end $$;

create function academy_private.exam_v2_submit(p_attempt uuid,p_answers jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=academy_private.require_learning_session(); a academy_private.exam_v2_attempts%rowtype; q jsonb; k text; chosen text; earned smallint:=0; prog public.academy_progress%rowtype; missed jsonb:='[]'::jsonb; result jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select * into a from academy_private.exam_v2_attempts where id=p_attempt and user_id=u for update;
 if not found then return jsonb_build_object('status','not_found'); end if;
 if a.submitted_at is not null then
  return a.receipt;
 end if;
 if a.expires_at<=now() then return jsonb_build_object('status','expired'); end if;
 if p_answers is null or jsonb_typeof(p_answers)<>'object' then raise exception 'Invalid answers' using errcode='22023'; end if;
 if (select count(*) from jsonb_object_keys(p_answers))<>10 then raise exception 'Exactly ten answers required' using errcode='22023';end if;
 for q in select value from jsonb_array_elements(a.questions) loop
  k:=q->>'id'; chosen:=p_answers->>k;
  if jsonb_typeof(p_answers->k) is distinct from 'string' or chosen is null or not exists(select 1 from jsonb_array_elements(q->'options') o where o->>'id'=chosen) then raise exception 'Invalid answer option' using errcode='22023';end if;
  if chosen=(a.key_map->k->>'correct') then earned:=earned+1;else missed:=missed||jsonb_build_array(a.key_map->k->>'topic');end if;
 end loop;
 -- Same canonical progress/attempt tables: one transaction, no reset of past results.
 insert into public.academy_attempts(id,user_id,lesson_id,score) values(a.id,u,a.lesson_id,earned);
 insert into public.academy_progress(user_id,lesson_id,stage,best_score,last_score) values(u,a.lesson_id,8,earned,earned)
 on conflict(user_id,lesson_id) do update set stage=8,best_score=greatest(academy_progress.best_score,excluded.best_score),last_score=excluded.last_score,updated_at=now();
 select * into prog from public.academy_progress where user_id=u and lesson_id=a.lesson_id;
 result:=jsonb_build_object('status','graded','attempt_id',a.id,'lesson_id',a.lesson_id,'version',a.version,'score',earned,'passed',earned>=7,'completed',prog.completed,'best_score',prog.best_score,'last_score',prog.last_score,'stage',prog.stage,'topics_to_review',missed);
 update academy_private.exam_v2_attempts set submitted_at=now(),score=earned,receipt=result where id=a.id;
 return result;
end $$;

create function public.academy_exam_v2_start(p_lesson smallint) returns jsonb language sql security invoker set search_path='' as $$select academy_private.exam_v2_start(p_lesson)$$;
create function public.academy_exam_v2_submit(p_attempt uuid,p_answers jsonb) returns jsonb language sql security invoker set search_path='' as $$select academy_private.exam_v2_submit(p_attempt,p_answers)$$;
revoke all on function academy_private.exam_v2_start(smallint),academy_private.exam_v2_submit(uuid,jsonb),public.academy_exam_v2_start(smallint),public.academy_exam_v2_submit(uuid,jsonb) from public,anon,authenticated;
grant execute on function academy_private.exam_v2_start(smallint),academy_private.exam_v2_submit(uuid,jsonb),public.academy_exam_v2_start(smallint),public.academy_exam_v2_submit(uuid,jsonb) to authenticated;

-- Legacy route must fail closed for new credit after cutover; old accepted IDs remain idempotent.
-- This deliberately preserves v1 behavior when rollout is empty or before the cutoff.
create or replace function academy_private.submit_exam(p_lesson smallint,p_answers smallint[],p_attempt uuid) returns jsonb language plpgsql security definer set search_path='' as $$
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
  if prior.user_id<>u or prior.lesson_id<>p_lesson or prior.score<>earned or exists(select 1 from academy_private.exam_v2_attempts where id=p_attempt) then raise exception 'Attempt identifier conflict' using errcode='22023'; end if;
 else
  if exists(select 1 from academy_private.exam_v2_rollout where lesson_id=p_lesson and legacy_cutoff<=now()) then raise exception 'Legacy exam closed; refresh to start the new exam' using errcode='22023'; end if;
  if (select count(*) from public.academy_attempts where user_id=u and attempted_at>now()-interval '1 minute')>=20 then raise exception 'Too many attempts; retry in a minute' using errcode='22023';end if;
  insert into public.academy_attempts(id,user_id,lesson_id,score) values(p_attempt,u,p_lesson,earned);
  insert into public.academy_progress(user_id,lesson_id,stage,best_score,last_score) values(u,p_lesson,8,earned,earned)
  on conflict(user_id,lesson_id) do update set stage=8,best_score=greatest(academy_progress.best_score,excluded.best_score),last_score=excluded.last_score,updated_at=now();
 end if;
 select * into prog from public.academy_progress where user_id=u and lesson_id=p_lesson;
 return jsonb_build_object('score',earned,'best_score',prog.best_score,'last_score',prog.last_score,'completed',prog.completed,'stage',prog.stage);
end $$;
-- Read-only profile history. No user-id argument; never return private keys or frozen questions.
create function academy_private.exam_v2_history() returns jsonb
language plpgsql stable security definer set search_path='' as $history$
declare u uuid:=academy_private.require_learning_session(); result jsonb;
begin
 with owned as (
  select id,lesson_id,version,submitted_at,score,
    jsonb_build_object('status','graded','attempt_id',id,'lesson_id',lesson_id,'version',version,
    'submitted_at',submitted_at,'score',score,'passed',score>=7,
    'completed',receipt->'completed','best_score',receipt->'best_score','last_score',receipt->'last_score',
    'stage',receipt->'stage','topics_to_review',receipt->'topics_to_review') as safe_receipt
  from academy_private.exam_v2_attempts where user_id=u and submitted_at is not null
 ), latest as (
  select distinct on(lesson_id) * from owned order by lesson_id,submitted_at desc,id desc
 ), recent as (
  select * from owned order by submitted_at desc,id desc limit 50
 )
 select jsonb_build_object('status','ready',
   'latest',coalesce((select jsonb_agg(safe_receipt order by lesson_id) from latest),'[]'::jsonb),
   'recent',coalesce((select jsonb_agg(safe_receipt order by submitted_at desc,id desc) from recent),'[]'::jsonb),
   'has_more',(select count(*)>50 from owned)) into result;
 return result;
end $history$;
create function public.academy_exam_v2_history() returns jsonb
language sql stable security invoker set search_path='' as $wrapper$select academy_private.exam_v2_history()$wrapper$;
revoke all on function academy_private.exam_v2_history(),public.academy_exam_v2_history() from public,anon,authenticated;
grant execute on function academy_private.exam_v2_history(),public.academy_exam_v2_history() to authenticated;

-- Extend the existing personal export without replacing or truncating its prior fields.
-- Export all own attempt metadata, including unfinished/expired attempts, not bank snapshots.
-- This draft does not retain the submitted option mapping; do not claim that it does.
create function academy_private.exam_v2_export_self() returns jsonb
language plpgsql stable security definer set search_path='' as $export$
declare u uuid:=academy_private.require_learning_session(); result jsonb;
begin
 select coalesce(jsonb_agg(jsonb_build_object(
  'attempt_id',id,'lesson_id',lesson_id,'version',version,'started_at',started_at,
  'expires_at',expires_at,'submitted_at',submitted_at,'score',score,
  'status',case when submitted_at is not null then 'graded' when expires_at<=now() then 'expired' else 'open' end,
  'topics_to_review',case when submitted_at is not null then receipt->'topics_to_review' else '[]'::jsonb end,
  'best_score_at_submission',receipt->'best_score','completed_at_submission',receipt->'completed'
 ) order by started_at,id),'[]'::jsonb) into result
 from academy_private.exam_v2_attempts where user_id=u;
 return result;
end $export$;
revoke all on function academy_private.exam_v2_export_self() from public,anon,authenticated;
grant execute on function academy_private.exam_v2_export_self() to authenticated;

create or replace function public.academy_export_my_learning() returns jsonb
language sql stable security invoker set search_path='' as $export_wrapper$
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
'reports',(select coalesce(jsonb_agg(to_jsonb(t)-'user_id' order by created_at),'[]'::jsonb) from public.academy_reports t where user_id=auth.uid()),
'academy_exam_v2_attempts',academy_private.exam_v2_export_self())
$export_wrapper$;
revoke all on function public.academy_export_my_learning() from public,anon,authenticated;
grant execute on function public.academy_export_my_learning() to authenticated;

commit;
-- No INSERT of rollout rows or private question bank in this draft.
