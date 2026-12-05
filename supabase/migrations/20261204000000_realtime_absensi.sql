-- Dashboard admin memantau tabel absensi lewat Supabase Realtime (postgres_changes).
-- Realtime tetap tunduk pada RLS: admin menerima semua perubahan, satpam hanya miliknya.
alter publication supabase_realtime add table public.absensi;
