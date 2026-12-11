-- Jalankan sekali di Supabase: SQL Editor > New query > paste > Run.

create table if not exists households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  invite_code text unique not null default substr(md5(random()::text || clock_timestamp()::text), 1, 8),
  created_at timestamptz not null default now()
);

create table if not exists members (
  user_id uuid primary key references auth.users on delete cascade,
  household_id uuid not null references households on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  created_at timestamptz not null default now()
);

create table if not exists chores (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  turn_user uuid not null references auth.users on delete cascade,
  status text not null default 'todo' check (status in ('todo', 'awaiting')),
  created_at timestamptz not null default now()
);

create table if not exists logs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households on delete cascade,
  chore_name text not null,
  done_by uuid not null,
  confirmed_by uuid not null,
  created_at timestamptz not null default now()
);

create index if not exists chores_household_idx on chores (household_id);
create index if not exists logs_household_idx on logs (household_id, created_at desc);

create or replace function my_household() returns uuid
language sql stable security definer set search_path = public as $$
  select household_id from members where user_id = auth.uid()
$$;

-- RLS: baca hanya data rumah sendiri. Semua perubahan lewat fungsi di bawah.
alter table households enable row level security;
alter table members enable row level security;
alter table chores enable row level security;
alter table logs enable row level security;

drop policy if exists h_select on households;
drop policy if exists m_select on members;
drop policy if exists c_select on chores;
drop policy if exists c_delete on chores;
drop policy if exists l_select on logs;
create policy h_select on households for select to authenticated using (id = my_household());
create policy m_select on members for select to authenticated using (household_id = my_household());
create policy c_select on chores for select to authenticated using (household_id = my_household());
create policy c_delete on chores for delete to authenticated using (household_id = my_household());
create policy l_select on logs for select to authenticated using (household_id = my_household());

revoke all on households, members, chores, logs from anon, authenticated;
grant select on households, members, chores, logs to authenticated;
grant delete on chores to authenticated;

create or replace function create_household(h_name text, d_name text) returns text
language plpgsql security definer set search_path = public as $$
declare hid uuid; code text;
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then raise exception 'Kamu sudah punya rumah'; end if;
  insert into households (name) values (h_name) returning id, invite_code into hid, code;
  insert into members (user_id, household_id, display_name) values (auth.uid(), hid, d_name);
  return code;
end $$;

create or replace function join_household(code text, d_name text) returns void
language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then raise exception 'Kamu sudah punya rumah'; end if;
  select id into hid from households where invite_code = lower(trim(code));
  if hid is null then raise exception 'Kode tidak ditemukan'; end if;
  if (select count(*) from members where household_id = hid) >= 2 then raise exception 'Rumah ini sudah berisi 2 orang'; end if;
  insert into members (user_id, household_id, display_name) values (auth.uid(), hid, d_name);
end $$;

create or replace function add_chore(c_name text, assignee uuid) returns void
language plpgsql security definer set search_path = public as $$
declare hid uuid := my_household();
begin
  if hid is null then raise exception 'Belum punya rumah'; end if;
  if not exists (select 1 from members where user_id = assignee and household_id = hid) then raise exception 'Orang tidak valid'; end if;
  insert into chores (household_id, name, turn_user) values (hid, c_name, assignee);
end $$;

create or replace function edit_chore(c_id uuid, c_name text, assignee uuid) returns void
language plpgsql security definer set search_path = public as $$
declare hid uuid := my_household();
begin
  if not exists (select 1 from members where user_id = assignee and household_id = hid) then raise exception 'Orang tidak valid'; end if;
  update chores set name = c_name, turn_user = assignee, status = 'todo' where id = c_id and household_id = hid;
end $$;

-- Pemilik giliran menandai selesai. Status jadi 'awaiting'.
create or replace function mark_done(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update chores set status = 'awaiting'
  where id = c_id and household_id = my_household() and turn_user = auth.uid() and status = 'todo';
  if not found then raise exception 'Bukan giliran kamu'; end if;
end $$;

-- Partner mengonfirmasi. Giliran pindah ke partner dan riwayat tercatat.
create or replace function confirm_done(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c chores;
begin
  select * into c from chores
  where id = c_id and household_id = my_household() and status = 'awaiting' and turn_user <> auth.uid()
  for update;
  if not found then raise exception 'Tidak ada yang perlu dikonfirmasi'; end if;
  insert into logs (household_id, chore_name, done_by, confirmed_by)
  values (c.household_id, c.name, c.turn_user, auth.uid());
  update chores set turn_user = auth.uid(), status = 'todo' where id = c_id;
end $$;

-- Partner menolak. Giliran tetap di pengerjanya.
create or replace function reject_done(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update chores set status = 'todo'
  where id = c_id and household_id = my_household() and status = 'awaiting' and turn_user <> auth.uid();
  if not found then raise exception 'Tidak ada yang perlu ditolak'; end if;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
