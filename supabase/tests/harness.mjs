// Shared by the database tests: an in-memory Postgres with a minimal Supabase stub and all migrations applied.
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';

const MIG = new URL('../migrations', import.meta.url).pathname;
export const db = new PGlite();

const stubs = `
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create schema storage; create schema realtime;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}', email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role' $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
create function storage.foldername(name text) returns text[] language sql as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
create table realtime.messages (id bigint, topic text);
create function realtime.topic() returns text language sql as $$ select 'x' $$;
create publication supabase_realtime;
grant usage on schema public, auth, storage, realtime to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
grant select on all tables in schema storage to authenticated;
`;
await db.exec(stubs);
for (const f of fs.readdirSync(MIG).sort()) {
  try { await db.exec(fs.readFileSync(path.join(MIG, f), 'utf8')); console.log('OK  ', f); }
  catch (e) { console.log('FAIL', f, e.message, e.position ?? ''); process.exit(1); }
}

export const asUser = async (uid, sql, params) => {
  await db.exec(`set request.jwt.claims = '${JSON.stringify({ sub: uid, role: 'authenticated' })}'; set role authenticated`);
  try { return await db.query(sql, params); } finally { await db.exec(`reset role; reset request.jwt.claims`); }
};
export const asService = async (sql, params) => {
  await db.exec(`set request.jwt.claims = '${JSON.stringify({ role: 'service_role' })}'; set role service_role`);
  try { return await db.query(sql, params); } finally { await db.exec(`reset role; reset request.jwt.claims`); }
};
export const expectFail = async (label, fn) => { try { await fn(); console.log('BUG ', label, 'should have failed'); process.exitCode = 1; } catch (e) { console.log('ok  ', label, '→', e.message); } };
export const asAnon = async (sql, params) => {
  await db.exec(`set request.jwt.claims = '${JSON.stringify({ role: 'anon' })}'; set role anon`);
  try { return await db.query(sql, params); } finally { await db.exec(`reset role; reset request.jwt.claims`); }
};
export const assert = (label, cond, extra = '') => { if (cond) console.log('ok  ', label, extra); else { console.log('BUG ', label, extra); process.exitCode = 1; } };
