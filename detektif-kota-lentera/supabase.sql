-- Jalankan di Supabase: menu SQL Editor -> New query -> tempel -> Run
-- Tabel laporan kesalahan kasus. Tidak menyimpan nama, IP, atau identitas pemain.

create table if not exists public.laporan_kasus (
  id        uuid primary key default gen_random_uuid(),
  kasus_id  text not null check (char_length(kasus_id) between 3 and 40),
  level     text not null check (level in ('paket','banjir','topeng','bayangan')),
  jenis     text not null check (jenis in ('jawaban_salah','penjelasan_keliru','tidak_netral','lainnya')),
  catatan   text check (catatan is null or char_length(catatan) <= 300),
  status    text not null default 'baru' check (status in ('baru','diperiksa','diperbaiki','ditolak')),
  dibuat    timestamptz not null default now()
);

-- Keamanan: RLS aktif. Pemain (anon) HANYA boleh menambah laporan baru.
alter table public.laporan_kasus enable row level security;

drop policy if exists "pemain boleh melapor" on public.laporan_kasus;
create policy "pemain boleh melapor"
  on public.laporan_kasus for insert to anon
  with check (status = 'baru');

-- Tidak ada policy select/update/delete untuk anon, jadi pemain tidak bisa membaca laporan orang lain.
-- Tim membaca dan mengubah status lewat Supabase Dashboard -> Table Editor (login akun Supabase).

-- Berguna untuk tim: kasus mana yang paling sering dilaporkan
-- select kasus_id, count(*) as jumlah from public.laporan_kasus where status = 'baru' group by kasus_id order by jumlah desc;

-- TAMBAHAN. Jalankan di SQL Editor Supabase (boleh setelah supabase.sql).
-- Menyimpan skor per level dengan nama yang SUDAH disamarkan oleh game (huruf pertama + ****).
-- Hanya dikirim jika pemain mencentang persetujuan di layar nama.

create table if not exists public.skor_level (
  id            uuid primary key default gen_random_uuid(),
  nama_samar    text not null check (nama_samar ~ '^.\*{4}$'),   -- database menolak nama yang tidak disamarkan
  level         text not null check (level in ('paket','banjir','topeng','bayangan')),
  skor          int  not null check (skor between 0 and 1000),
  vonis_tepat   int  not null check (vonis_tepat between 0 and 10),
  jumlah_kasus  int  not null check (jumlah_kasus between 1 and 10),
  skor_kasus    int[] not null check (cardinality(skor_kasus) between 1 and 10 and 0 <= all(skor_kasus) and 100 >= all(skor_kasus)),
  dibuat        timestamptz not null default now()
);

alter table public.skor_level enable row level security;

drop policy if exists "pemain boleh kirim skor" on public.skor_level;
create policy "pemain boleh kirim skor"
  on public.skor_level for insert to anon
  with check (true);

grant insert on public.skor_level to anon;
grant insert on public.laporan_kasus to anon;   -- pelengkap untuk tabel laporan (aman dijalankan ulang)

-- Pemain (anon) hanya bisa menambah. Membaca skor hanya lewat dashboard Supabase oleh tim.
