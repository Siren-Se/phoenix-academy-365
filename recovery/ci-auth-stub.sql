-- TEST ONLY: minimal Supabase Auth substitutes for isolated PostgreSQL CI.
-- Never execute against Supabase or a production database.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key,created_at timestamptz not null default now());
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id) on delete cascade,created_at timestamptz not null default now(),not_after timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb) $$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.uid(),auth.jwt() to anon,authenticated;

-- TEST ONLY: Supabase pgcrypto schema used by analytics token hashing.
create schema extensions;
create extension if not exists pgcrypto with schema extensions;
