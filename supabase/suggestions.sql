-- اقتراحات وملاحظات الزبائن من فورم «من نحن». تظهر للأدمن في تبويب «الاقتراحات».
-- خاص: بدون سياسة قراءة، فيُقرأ ويُكتب من الخادم فقط بمفتاح الخدمة. آمن للتشغيل أكثر من مرة.
-- شغّله في Supabase (SQL Editor) قبل نشر الكود الجديد.
create table if not exists suggestion (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  message    text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists suggestion_created_idx on suggestion (created_at desc);
alter table suggestion enable row level security;
