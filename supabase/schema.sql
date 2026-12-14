-- Aman dijalankan berulang. Supabase: SQL Editor > New query > paste > Run.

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

-- ===== Migrasi v2: peran pemilik/anggota, username, status tugas baru =====
alter table members add column if not exists role text not null default 'member' check (role in ('owner', 'member'));
alter table members add column if not exists username text;
update members set username = 'user' || substr(replace(user_id::text, '-', ''), 1, 8) where username is null;
update members set role = 'owner'
  where user_id in (select distinct on (household_id) user_id from members order by household_id, created_at)
    and not exists (select 1 from members x where x.household_id = members.household_id and x.role = 'owner');
alter table members add column if not exists gender text check (gender in ('cowok', 'cewek'));
create unique index if not exists members_gender_per_house on members (household_id, gender) where gender is not null;
alter table members add column if not exists username_changed boolean not null default false;
alter table members alter column username set not null;
alter table members drop constraint if exists members_username_fmt;
alter table members add constraint members_username_fmt check (username ~ '^[a-z0-9_]{3,20}$');
create unique index if not exists members_username_key on members (lower(username));
alter table chores drop constraint if exists chores_status_check;
alter table chores add constraint chores_status_check check (status in ('todo', 'awaiting', 'proposed', 'rejected', 'skip_requested'));
alter table chores add column if not exists proof_path text;
alter table chores add column if not exists pending_turn uuid references auth.users on delete set null;
alter table chores add column if not exists skip_reason text check (char_length(skip_reason) <= 120);
alter table logs add column if not exists kind text not null default 'done' check (kind in ('done', 'skip'));
alter table logs add column if not exists proof_path text;
alter table logs add column if not exists note text;

-- Foto bukti: bucket privat, folder pertama = id rumah.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
drop policy if exists proofs_select on storage.objects;
drop policy if exists proofs_insert on storage.objects;
create policy proofs_select on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = public.my_household()::text);
create policy proofs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = public.my_household()::text);

create or replace function my_household() returns uuid
language sql stable security definer set search_path = public as $$
  select household_id from members where user_id = auth.uid()
$$;

create or replace function is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'owner' from members where user_id = auth.uid()), false)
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
create policy l_select on logs for select to authenticated using (household_id = my_household());

revoke all on households, members, chores, logs from anon, authenticated;
grant select on households, members, chores, logs to authenticated;

drop function if exists create_household(text, text);
drop function if exists join_household(text, text);
drop function if exists create_household(text, text, text);
drop function if exists join_household(text, text, text);

create or replace function create_household(h_name text, d_name text, u_name text, g text) returns text
language plpgsql security definer set search_path = public as $$
declare hid uuid; code text; uname text := lower(trim(u_name));
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then raise exception 'Kamu sudah punya rumah'; end if;
  if uname !~ '^[a-z0-9_]{3,20}$' then raise exception 'Username 3-20 karakter: huruf kecil, angka, atau _'; end if;
  if g not in ('cowok', 'cewek') then raise exception 'Pilih karakter cowok atau cewek'; end if;
  insert into households (name) values (trim(h_name)) returning id, invite_code into hid, code;
  insert into members (user_id, household_id, display_name, username, role, gender) values (auth.uid(), hid, trim(d_name), uname, 'owner', g);
  return code;
exception when unique_violation then raise exception 'Username sudah dipakai';
end $$;

create or replace function join_household(code text, d_name text, u_name text, g text) returns void
language plpgsql security definer set search_path = public as $$
declare hid uuid; uname text := lower(trim(u_name));
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then raise exception 'Kamu sudah punya rumah'; end if;
  if uname !~ '^[a-z0-9_]{3,20}$' then raise exception 'Username 3-20 karakter: huruf kecil, angka, atau _'; end if;
  if g not in ('cowok', 'cewek') then raise exception 'Pilih karakter cowok atau cewek'; end if;
  select id into hid from households where invite_code = lower(trim(code));
  if hid is null then raise exception 'Kode tidak ditemukan'; end if;
  if (select count(*) from members where household_id = hid) >= 2 then raise exception 'Rumah ini sudah berisi 2 orang'; end if;
  if exists (select 1 from members where household_id = hid and gender = g) then raise exception 'Karakter itu sudah dipilih partnermu. Pilih yang satunya.'; end if;
  insert into members (user_id, household_id, display_name, username, role, gender) values (auth.uid(), hid, trim(d_name), uname, 'member', g);
exception when unique_violation then raise exception 'Username sudah dipakai';
end $$;

-- Karakter yang sudah dipakai di rumah dengan kode ini (untuk menonaktifkan pilihan di form gabung).
create or replace function gender_for_code(c text) returns text
language sql stable security definer set search_path = public as $$
  select m.gender from members m join households h on h.id = m.household_id where h.invite_code = lower(trim(c)) limit 1
$$;

-- Ganti karakter sendiri. Tidak boleh sama dengan partner.
create or replace function set_gender(g text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if g not in ('cowok', 'cewek') then raise exception 'Pilih karakter cowok atau cewek'; end if;
  if exists (select 1 from members where household_id = my_household() and user_id <> auth.uid() and gender = g) then
    raise exception 'Karakter itu sudah dipilih partnermu. Pilih yang satunya.';
  end if;
  update members set gender = g where user_id = auth.uid();
end $$;

-- Dipakai halaman masuk untuk mengubah username menjadi email.
create or replace function email_for_username(u text) returns text
language sql stable security definer set search_path = public, auth as $$
  select au.email::text from members m join auth.users au on au.id = m.user_id where lower(m.username) = lower(trim(u))
$$;

-- Cek username sebelum dipakai. Hanya untuk user yang sudah login.
create or replace function username_available(u text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from members where lower(username) = lower(trim(u)) and user_id <> auth.uid())
$$;

-- Ganti username, hanya sekali selamanya.
create or replace function change_username(u text) returns void
language plpgsql security definer set search_path = public as $$
declare uname text := lower(trim(u));
begin
  if (select username_changed from members where user_id = auth.uid()) then raise exception 'Username hanya bisa diganti sekali'; end if;
  if uname !~ '^[a-z0-9_]{3,20}$' then raise exception 'Username 3-20 karakter: huruf kecil, angka, atau _'; end if;
  if exists (select 1 from members where lower(username) = uname and user_id <> auth.uid()) then raise exception 'Username sudah dipakai'; end if;
  update members set username = uname, username_changed = true where user_id = auth.uid();
  if not found then raise exception 'Belum punya rumah'; end if;
exception when unique_violation then raise exception 'Username sudah dipakai';
end $$;

create or replace function rename_household(h_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'Hanya pembuat rumah yang boleh mengubah nama rumah'; end if;
  update households set name = trim(h_name) where id = my_household();
end $$;

-- Hanya pemilik. Kalau partner sudah ada, tugas berstatus 'proposed' sampai partner menerima.
create or replace function add_chore(c_name text, assignee uuid) returns void
language plpgsql security definer set search_path = public as $$
declare hid uuid := my_household(); has_partner boolean;
begin
  if not is_owner() then raise exception 'Hanya pembuat rumah yang boleh menambah tugas'; end if;
  if not exists (select 1 from members where user_id = assignee and household_id = hid) then raise exception 'Orang tidak valid'; end if;
  select count(*) >= 2 into has_partner from members where household_id = hid;
  insert into chores (household_id, name, turn_user, status)
  values (hid, trim(c_name), assignee, case when has_partner then 'proposed' else 'todo' end);
end $$;

-- Nama langsung berubah. Ganti giliran pada tugas yang sudah jalan jadi usulan sampai partner setuju.
create or replace function edit_chore(c_id uuid, c_name text, assignee uuid) returns void
language plpgsql security definer set search_path = public as $$
declare hid uuid := my_household(); has_partner boolean; c chores;
begin
  if not is_owner() then raise exception 'Hanya pembuat rumah yang boleh mengubah tugas'; end if;
  if not exists (select 1 from members where user_id = assignee and household_id = hid) then raise exception 'Orang tidak valid'; end if;
  select * into c from chores where id = c_id and household_id = hid for update;
  if not found then raise exception 'Tugas tidak ditemukan'; end if;
  select count(*) >= 2 into has_partner from members where household_id = hid;
  if c.status in ('proposed', 'rejected') then
    update chores set name = trim(c_name), turn_user = assignee, status = case when has_partner then 'proposed' else 'todo' end where id = c_id;
  elsif not has_partner then
    update chores set name = trim(c_name), turn_user = assignee, pending_turn = null where id = c_id;
  else
    if assignee <> c.turn_user and c.status <> 'todo' then raise exception 'Giliran hanya bisa diubah saat tugas belum dikerjakan'; end if;
    update chores set name = trim(c_name), pending_turn = case when assignee = c.turn_user then null else assignee end where id = c_id;
  end if;
end $$;

create or replace function cancel_turn_change(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'Hanya pembuat rumah yang boleh membatalkan'; end if;
  update chores set pending_turn = null where id = c_id and household_id = my_household() and pending_turn is not null;
  if not found then raise exception 'Tidak ada usulan ganti giliran'; end if;
end $$;

-- Partner menyetujui atau menolak usulan ganti giliran.
create or replace function approve_turn_change(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if is_owner() then raise exception 'Usulan ganti giliran disetujui oleh partner'; end if;
  update chores set turn_user = pending_turn, pending_turn = null
  where id = c_id and household_id = my_household() and pending_turn is not null and status = 'todo';
  if not found then raise exception 'Tidak ada usulan ganti giliran'; end if;
end $$;

create or replace function reject_turn_change(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if is_owner() then raise exception 'Usulan ganti giliran ditolak oleh partner'; end if;
  update chores set pending_turn = null where id = c_id and household_id = my_household() and pending_turn is not null;
  if not found then raise exception 'Tidak ada usulan ganti giliran'; end if;
end $$;

create or replace function delete_chore(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'Hanya pembuat rumah yang boleh menghapus tugas'; end if;
  delete from chores where id = c_id and household_id = my_household();
end $$;

-- Partner menerima atau menolak tugas baru.
create or replace function accept_chore(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if is_owner() then raise exception 'Tugas baru diterima oleh partner'; end if;
  update chores set status = 'todo' where id = c_id and household_id = my_household() and status = 'proposed';
  if not found then raise exception 'Tidak ada tugas yang perlu diterima'; end if;
end $$;

create or replace function reject_chore(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if is_owner() then raise exception 'Tugas baru ditolak oleh partner'; end if;
  update chores set status = 'rejected' where id = c_id and household_id = my_household() and status = 'proposed';
  if not found then raise exception 'Tidak ada tugas yang perlu ditolak'; end if;
end $$;

-- Pemilik giliran menandai selesai, opsional dengan foto bukti. Status jadi 'awaiting'.
drop function if exists mark_done(uuid);
create or replace function mark_done(c_id uuid, proof text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if proof is not null and split_part(proof, '/', 1) <> my_household()::text then raise exception 'Foto tidak valid'; end if;
  update chores set status = 'awaiting', proof_path = proof, pending_turn = null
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
  insert into logs (household_id, chore_name, done_by, confirmed_by, proof_path)
  values (c.household_id, c.name, c.turn_user, auth.uid(), c.proof_path);
  update chores set turn_user = auth.uid(), status = 'todo', proof_path = null, pending_turn = null where id = c_id;
end $$;

-- Partner menolak. Giliran tetap di pengerjanya.
create or replace function reject_done(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update chores set status = 'todo', proof_path = null
  where id = c_id and household_id = my_household() and status = 'awaiting' and turn_user <> auth.uid();
  if not found then raise exception 'Tidak ada yang perlu ditolak'; end if;
end $$;

-- Lewati giliran: pemegang giliran mengajukan, partner menyetujui atau menolak.
create or replace function request_skip(c_id uuid, reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(trim(coalesce(reason, ''))) = 0 then raise exception 'Tulis alasannya dulu'; end if;
  if (select count(*) from members where household_id = my_household()) < 2 then raise exception 'Partner belum gabung'; end if;
  update chores set status = 'skip_requested', skip_reason = left(trim(reason), 120), pending_turn = null
  where id = c_id and household_id = my_household() and turn_user = auth.uid() and status = 'todo';
  if not found then raise exception 'Bukan giliran kamu'; end if;
end $$;

create or replace function cancel_skip(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update chores set status = 'todo', skip_reason = null
  where id = c_id and household_id = my_household() and turn_user = auth.uid() and status = 'skip_requested';
  if not found then raise exception 'Tidak ada permintaan lewati'; end if;
end $$;

create or replace function approve_skip(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c chores;
begin
  select * into c from chores
  where id = c_id and household_id = my_household() and status = 'skip_requested' and turn_user <> auth.uid()
  for update;
  if not found then raise exception 'Tidak ada permintaan lewati'; end if;
  insert into logs (household_id, chore_name, done_by, confirmed_by, kind, note)
  values (c.household_id, c.name, c.turn_user, auth.uid(), 'skip', c.skip_reason);
  update chores set turn_user = auth.uid(), status = 'todo', skip_reason = null, pending_turn = null where id = c_id;
end $$;

create or replace function reject_skip(c_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update chores set status = 'todo', skip_reason = null
  where id = c_id and household_id = my_household() and status = 'skip_requested' and turn_user <> auth.uid();
  if not found then raise exception 'Tidak ada permintaan lewati'; end if;
end $$;

-- ===== v5: pengingat tugas basi + catatan per tugas =====
alter table chores add column if not exists status_since timestamptz not null default now();

-- Catat waktu setiap kali status atau giliran berubah. Dipakai untuk menandai tugas yang tertahan lama.
create or replace function touch_status_since() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status or new.turn_user is distinct from old.turn_user then
    new.status_since := now();
  end if;
  return new;
end $$;
drop trigger if exists chores_status_since on chores;
create trigger chores_status_since before update on chores for each row execute function touch_status_since();

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households on delete cascade,
  chore_id uuid not null references chores on delete cascade,
  author uuid not null references auth.users on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists comments_chore_idx on comments (chore_id, created_at);
alter table comments enable row level security;
drop policy if exists cm_select on comments;
create policy cm_select on comments for select to authenticated using (household_id = my_household());
revoke all on comments from anon, authenticated;
grant select on comments to authenticated;

create or replace function add_comment(c_id uuid, body text) returns void
language plpgsql security definer set search_path = public as $$
declare hid uuid := my_household();
begin
  if char_length(trim(coalesce(body, ''))) = 0 then raise exception 'Catatan masih kosong'; end if;
  if not exists (select 1 from chores where id = c_id and household_id = hid) then raise exception 'Tugas tidak ditemukan'; end if;
  insert into comments (household_id, chore_id, author, body) values (hid, c_id, auth.uid(), left(trim(body), 300));
end $$;

create or replace function delete_comment(cm_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from comments where id = cm_id and author = auth.uid() and household_id = my_household();
  if not found then raise exception 'Hanya penulis yang bisa menghapus catatan'; end if;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function email_for_username(text) to anon;
