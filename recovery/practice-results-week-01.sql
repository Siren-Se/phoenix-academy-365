-- Deployed migration academy_practice_results_week_01. Voluntary results, no XP.
create table public.academy_practice_results (user_id uuid not null references auth.users(id) on delete cascade,week smallint not null check(week=1),score smallint not null check(score between 0 and 7),completed_at timestamptz not null default now(),primary key(user_id,week,score));
alter table public.academy_practice_results enable row level security;
revoke all on public.academy_practice_results from public,anon,authenticated;
grant select on public.academy_practice_results to authenticated;
grant insert(user_id,week,score) on public.academy_practice_results to authenticated;
create policy practice_read_own on public.academy_practice_results for select to authenticated using ((select auth.uid())=user_id);
create policy practice_insert_own on public.academy_practice_results for insert to authenticated with check ((select auth.uid())=user_id);
