-- عدّاد طلبات/استفسارات واتساب: سطر لكل ضغطة على زر واتساب في صفحة الموديل أو بطاقته.
-- نخزّن فقط اسم الموديل ونوع الطلب ومصدره ووقته (لا اسم الزبون ولا جواله).
-- خاص: بدون سياسة قراءة، فيُقرأ ويُكتب من الخادم فقط بمفتاح الخدمة. آمن للتشغيل أكثر من مرة.
-- شغّله في Supabase (SQL Editor) قبل نشر الكود الجديد.
create table if not exists order_request (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid,
  product_name text not null default '',
  kind         text not null check (kind in ('order', 'inquiry')),
  source       text not null check (source in ('page', 'card')),
  created_at   timestamptz not null default now()
);
create index if not exists order_request_created_idx on order_request (created_at desc);
alter table order_request enable row level security;
