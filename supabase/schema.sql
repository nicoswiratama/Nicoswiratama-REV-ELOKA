-- =====================================================================
-- NICO REV AI - skema database (Supabase / Postgres)
-- Jalankan SEKALI di Supabase > SQL Editor. Aman dijalankan ulang.
--
-- Level user:
--   master : akses penuh, atur semua user, hapus user, hapus properti
--   admin  : semua properti + SOP, approve & atur editor/viewer
--   editor : lihat & ubah HANYA properti yang ditugaskan
--   viewer : lihat saja, HANYA properti yang ditugaskan
-- Semua aturan ditegakkan di database (RLS), bukan cuma di tampilan.
-- =====================================================================

create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  full_name    text not null default '',
  role         text not null default 'viewer'  check (role in ('master','admin','editor','viewer')),
  status       text not null default 'pending' check (status in ('pending','active','suspended')),
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz
);

create table if not exists public.properties (
  id         text primary key check (length(id) between 1 and 100),
  name       text not null,
  data       jsonb not null,
  version    integer not null default 1,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz            -- hapus = masuk arsip, bisa dipulihkan
);

create table if not exists public.property_members (
  property_id text not null references public.properties(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  primary key (property_id, user_id)
);
create index if not exists property_members_user_idx on public.property_members(user_id);

-- Isi tiap menu disimpan per (scope, scope_id, key):
--   org      -> scope_id 'org'         (SOP, standard setup)
--   property -> scope_id = property id (pricing, notes, OTA checker, dst)
--   user     -> scope_id = user id     (tab aktif, riwayat chat)
create table if not exists public.app_data (
  scope      text not null check (scope in ('org','property','user')),
  scope_id   text not null,
  key        text not null check (length(key) between 1 and 100),
  value      jsonb not null,
  version    integer not null default 1,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (scope, scope_id, key)
);
create index if not exists app_data_updated_idx on public.app_data(updated_at);

create table if not exists public.activity_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor_id    uuid,
  actor_email text,
  action      text not null,
  target      text not null default '',
  detail      jsonb not null default '{}'::jsonb
);
create index if not exists activity_log_at_idx on public.activity_log(at desc);

create table if not exists public.ai_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day     date not null default current_date,
  calls   integer not null default 0,
  primary key (user_id, day)
);

-- ---------- Fungsi pembantu hak akses ----------

create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and status = 'active'
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.my_role() in ('master','admin'), false)
$$;

create or replace function public.can_view_property(pid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.properties p where p.id = pid and p.deleted_at is null)
     and (public.is_admin() or (public.my_role() is not null and exists (
           select 1 from public.property_members m where m.property_id = pid and m.user_id = auth.uid())))
$$;

create or replace function public.can_edit_property(pid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.my_role() in ('master','admin','editor'), false) and public.can_view_property(pid)
$$;

create or replace function public.write_log(p_action text, p_target text, p_detail jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.activity_log(actor_id, actor_email, action, target, detail)
  values (auth.uid(), (select email from public.profiles where id = auth.uid()), p_action, p_target, p_detail)
$$;

-- ---------- User baru selalu masuk sebagai "pending" ----------

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Role/status TIDAK pernah dibaca dari metadata karena bisa diisi pendaftar.
  insert into public.profiles(id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120))
  on conflict (id) do nothing;
  insert into public.activity_log(actor_id, actor_email, action, target)
  values (new.id, new.email, 'user.register', coalesce(new.email, ''));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function public.handle_user_email_change();

insert into public.profiles(id, email)
select id, coalesce(email, '') from auth.users on conflict (id) do nothing;

-- ---------- Row Level Security ----------

alter table public.profiles         enable row level security;
alter table public.properties       enable row level security;
alter table public.property_members enable row level security;
alter table public.app_data         enable row level security;
alter table public.activity_log     enable row level security;
alter table public.ai_usage         enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists properties_read on public.properties;
create policy properties_read on public.properties for select to authenticated
  using (public.can_view_property(id));

drop policy if exists members_read on public.property_members;
create policy members_read on public.property_members for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists app_data_read on public.app_data;
create policy app_data_read on public.app_data for select to authenticated using (
  case scope
    when 'org'      then (select public.my_role()) is not null
    when 'property' then public.can_view_property(scope_id)
    when 'user'     then scope_id = (select auth.uid())::text and (select public.my_role()) is not null
    else false
  end);

drop policy if exists log_read on public.activity_log;
create policy log_read on public.activity_log for select to authenticated
  using ((select public.is_admin()));

-- Klien hanya boleh membaca tabel. Semua penulisan lewat fungsi di bawah.
revoke all on public.profiles, public.properties, public.property_members,
              public.app_data, public.activity_log, public.ai_usage from anon, authenticated;
grant select on public.profiles, public.properties, public.property_members,
                public.app_data, public.activity_log to authenticated;

-- ---------- Penyimpanan data ----------
-- p_base = versi yang terakhir dilihat klien (0 = belum ada). Kalau orang lain
-- sudah menyimpan versi lebih baru, balikan ok=false + data terbaru, bukan menimpa.

create or replace function public.save_app_data(
  p_scope text, p_scope_id text, p_key text, p_value jsonb, p_base integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  cur public.app_data;
  v   jsonb := coalesce(p_value, 'null'::jsonb);
begin
  if not coalesce(case p_scope
       when 'org'      then p_scope_id = 'org' and public.is_admin()
       when 'property' then public.can_edit_property(p_scope_id)
       when 'user'     then p_scope_id = auth.uid()::text and public.my_role() is not null
       else false end, false) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if octet_length(v::text) > 5000000 then
    raise exception 'Data terlalu besar (maks 5 MB)' using errcode = '22023';
  end if;

  insert into public.app_data(scope, scope_id, key, value, updated_by)
  values (p_scope, p_scope_id, p_key, v, auth.uid())
  on conflict do nothing returning * into cur;

  if not found then
    update public.app_data
       set value = v, version = version + 1, updated_by = auth.uid(), updated_at = clock_timestamp()
     where scope = p_scope and scope_id = p_scope_id and key = p_key and version = p_base
     returning * into cur;
    if not found then
      select * into cur from public.app_data
       where scope = p_scope and scope_id = p_scope_id and key = p_key;
      return jsonb_build_object('ok', false, 'version', cur.version, 'value', cur.value);
    end if;
  end if;

  -- Catat aktivitas, maksimal satu baris per orang/data tiap 10 menit.
  if p_scope <> 'user' and not exists (
    select 1 from public.activity_log
     where actor_id = auth.uid() and action = 'data.update' and target = p_key
       and detail->>'scope_id' = p_scope_id and at > now() - interval '10 minutes') then
    perform public.write_log('data.update', p_key, jsonb_build_object(
      'scope_id', p_scope_id,
      'property', (select name from public.properties where id = p_scope_id)));
  end if;
  return jsonb_build_object('ok', true, 'version', cur.version);
end $$;

create or replace function public.save_property(p_id text, p_data jsonb, p_base integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  cur   public.properties;
  nm    text := left(coalesce(p_data->>'name', ''), 200);
  is_new boolean := not exists (select 1 from public.properties where id = p_id);
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'Data properti tidak valid' using errcode = '22023';
  end if;
  if is_new then
    if not public.is_admin() then raise exception 'Akses ditolak' using errcode = '42501'; end if;
    insert into public.properties(id, name, data, created_by, updated_by)
    values (p_id, nm, p_data, auth.uid(), auth.uid()) returning * into cur;
    perform public.write_log('property.create', nm, jsonb_build_object('id', p_id));
    return jsonb_build_object('ok', true, 'version', cur.version);
  end if;

  if not public.can_edit_property(p_id) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  update public.properties
     set name = nm, data = p_data, version = version + 1,
         updated_by = auth.uid(), updated_at = clock_timestamp()
   where id = p_id and version = p_base returning * into cur;
  if not found then
    select * into cur from public.properties where id = p_id;
    return jsonb_build_object('ok', false, 'version', cur.version, 'value', cur.data);
  end if;
  if not exists (select 1 from public.activity_log
     where actor_id = auth.uid() and action = 'property.update' and detail->>'id' = p_id
       and at > now() - interval '10 minutes') then
    perform public.write_log('property.update', nm, jsonb_build_object('id', p_id));
  end if;
  return jsonb_build_object('ok', true, 'version', cur.version);
end $$;

create or replace function public.delete_property(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare nm text;
begin
  if not public.is_admin() then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  update public.properties set deleted_at = now() where id = p_id and deleted_at is null returning name into nm;
  if found then perform public.write_log('property.archive', nm, jsonb_build_object('id', p_id)); end if;
end $$;

create or replace function public.archived_properties()
returns table(id text, name text, deleted_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name, p.deleted_at from public.properties p
   where p.deleted_at is not null and public.is_admin() order by p.deleted_at desc
$$;

create or replace function public.restore_property(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare nm text;
begin
  if not public.is_admin() then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  update public.properties set deleted_at = null where id = p_id and deleted_at is not null returning name into nm;
  if found then perform public.write_log('property.restore', nm, jsonb_build_object('id', p_id)); end if;
end $$;

-- ---------- Sesi & manajemen user ----------

-- Dipanggil aplikasi tiap menit: catat "terakhir online" + ambil hak akses terbaru.
create or replace function public.touch_session() returns public.profiles
language sql security definer set search_path = '' as $$
  update public.profiles set last_seen_at = now() where id = auth.uid() returning *
$$;

create or replace function public.log_login() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not exists (select 1 from public.activity_log
     where actor_id = auth.uid() and action = 'user.login' and at > now() - interval '1 minute') then
    perform public.write_log('user.login', '');
  end if;
end $$;

create or replace function public.admin_update_user(
  p_user uuid, p_role text, p_status text, p_property_ids text[]
) returns void language plpgsql security definer set search_path = '' as $$
declare
  t  public.profiles;
  me text := public.my_role();
begin
  if not public.is_admin() then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  select * into t from public.profiles where id = p_user for update;
  if not found then raise exception 'User tidak ditemukan'; end if;
  if p_user = auth.uid() then raise exception 'Tidak bisa mengubah akses akun sendiri'; end if;
  if me <> 'master' and (t.role in ('master','admin') or p_role in ('master','admin')) then
    raise exception 'Hanya master yang bisa mengatur level master/admin' using errcode = '42501';
  end if;
  update public.profiles set role = p_role, status = p_status where id = p_user;
  delete from public.property_members where user_id = p_user;
  if p_role in ('editor','viewer') then
    insert into public.property_members(property_id, user_id)
    select p.id, p_user from public.properties p where p.id = any(coalesce(p_property_ids, '{}'));
  end if;
  perform public.write_log('user.update', t.email, jsonb_build_object(
    'role', p_role, 'status', p_status, 'properties', coalesce(array_length(p_property_ids, 1), 0)));
end $$;

create or replace function public.admin_delete_user(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.profiles;
begin
  if public.my_role() is distinct from 'master' then
    raise exception 'Hanya master yang bisa menghapus user' using errcode = '42501';
  end if;
  if p_user = auth.uid() then raise exception 'Tidak bisa menghapus akun sendiri'; end if;
  select * into t from public.profiles where id = p_user;
  if not found then raise exception 'User tidak ditemukan'; end if;
  delete from public.app_data where scope = 'user' and scope_id = p_user::text;
  delete from auth.users where id = p_user;   -- profil & penugasan ikut terhapus
  perform public.write_log('user.delete', t.email, jsonb_build_object('role', t.role));
end $$;

-- Kuota AI per user per hari, dipanggil Edge Function "gemini".
create or replace function public.consume_ai_quota() returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if public.my_role() is null then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  insert into public.ai_usage as u (user_id, calls) values (auth.uid(), 1)
  on conflict (user_id, day) do update set calls = u.calls + 1 returning calls into n;
  return n <= 200;
end $$;

-- Dijalankan pemilik database di SQL Editor untuk menunjuk master pertama:
--   select public.make_master('email@anda.com');
create or replace function public.make_master(p_email text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set role = 'master', status = 'active' where lower(email) = lower(trim(p_email));
  if not found then raise exception 'Email % belum terdaftar. Daftar dulu lewat aplikasi.', p_email; end if;
  return p_email || ' sekarang MASTER';
end $$;

-- ---------- Izin menjalankan fungsi ----------

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.my_role(), public.is_admin(), public.can_view_property(text), public.can_edit_property(text),
  public.save_app_data(text, text, text, jsonb, integer), public.save_property(text, jsonb, integer),
  public.delete_property(text), public.archived_properties(), public.restore_property(text),
  public.touch_session(), public.log_login(),
  public.admin_update_user(uuid, text, text, text[]), public.admin_delete_user(uuid),
  public.consume_ai_quota()
to authenticated;
