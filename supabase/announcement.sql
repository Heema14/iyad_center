-- شريط الإعلان المتحرك: نصه، وهل يظهر للزوار. آمن للتشغيل أكثر من مرة.
-- شغّله في Supabase (SQL Editor) قبل نشر الكود الجديد.
alter table store add column if not exists announcement text not null default '';
alter table store add column if not exists announcement_on boolean not null default false;
