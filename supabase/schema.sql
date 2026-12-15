
create extension if not exists pg_graphql;

comment on schema public is e'@graphql({"inflect_names": true, "max_rows": 1000})';

-- 2) الجداول (أسماء مفردة حتى تكون أسماء GraphQL متوقعة)
create table if not exists category (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  position   int  not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists product (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  category_id uuid not null references category (id) on delete restrict,
  price       double precision not null check (price > 0),
  old_price   double precision,
  sizes       text[] not null default '{}',
  description text not null default '',
  image       text not null default '',
  is_new      boolean not null default false,
  created_at  timestamptz not null default now()
);
-- الموسم: all = كل المواسم، summer = صيفي، winter = شتوي
alter table product add column if not exists season text not null default 'all'
  check (season in ('all', 'summer', 'winter'));
-- ألوان الموديل: لكل لون اسم ونقطة لون (hex) وصورة اختيارية. تُحذف مع الموديل
create table if not exists product_color (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references product (id) on delete cascade,
  name       text not null,
  hex        text not null default '#cccccc',
  image      text not null default '',
  position   int  not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_color_product_idx on product_color (product_id);

create index if not exists product_category_idx on product (category_id);
create index if not exists product_price_idx on product (price);

create table if not exists slide (
  id         uuid primary key default gen_random_uuid(),
  tag        text not null default '',
  title      text not null,
  subtitle   text not null default '',
  cta        text not null default 'تصفّح',
  target     text not null default '#products',
  theme      text not null default 'forest', -- forest | ink | gold أو رمز لون مثل #7a1f3d
  position   int  not null default 0,
  created_at timestamptz not null default now()
);

-- ألوان الشرائح: لم يعد اللون محصوراً بـ forest / ink / gold، بل يقبل أيضاً رمز لون مثل #7a1f3d.
-- نحذف قيد الفحص القديم على عمود theme. التحقق من القيمة يتم في الخادم (lib/validate.ts).
do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'slide'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%theme%'
  loop
    execute format('alter table slide drop constraint %I', c);
  end loop;
end $$;

-- فروع المحل: lat/lng هما موقع الفرع على الخريطة (يضبطهما الأدمن)
create table if not exists branch (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  details    text not null default '',
  lat        double precision,
  lng        double precision,
  created_at timestamptz not null default now()
);

-- مخزون كل مقاس في كل فرع: صف لكل (موديل، فرع، مقاس).
-- quantity = 0 يعني نفد. موديل بلا أي صف هنا يُعتبر "غير متتبَّع" ويظهر متوفراً.
-- يُحذف مخزون الموديل عند حذفه، ومخزون الفرع عند حذف الفرع.
create table if not exists product_inventory (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references product (id) on delete cascade,
  branch_id  uuid not null references branch (id) on delete cascade,
  size       text not null,
  quantity   int  not null default 0 check (quantity >= 0),
  unique (product_id, branch_id, size)
);
create index if not exists product_inventory_product_idx on product_inventory (product_id);
create index if not exists product_inventory_branch_idx on product_inventory (branch_id);

-- العروض: خصم بنسبة % على موديلات محددة بين تاريخين. التواريخ لحظات بتوقيت UTC،
-- والأدمن يختارها كأيام بتوقيت غزة (البداية أول اليوم، والنهاية آخره).
create table if not exists offer (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text not null default '',
  discount    int  not null check (discount between 1 and 90),
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);

-- ربط العرض بموديلاته. يُحذف الربط مع حذف العرض أو الموديل
create table if not exists offer_product (
  id         uuid primary key default gen_random_uuid(),
  offer_id   uuid not null references offer (id) on delete cascade,
  product_id uuid not null references product (id) on delete cascade,
  unique (offer_id, product_id)
);
create index if not exists offer_product_offer_idx on offer_product (offer_id);
create index if not exists offer_product_product_idx on offer_product (product_id);

-- سجل عمليات الأدمن (بسيط: ماذا ومتى). خاص: لا توجد سياسة قراءة عامة،
-- فيُقرأ ويُكتب عبر مفتاح الخدمة من الخادم فقط.
create table if not exists activity_log (
  id         uuid primary key default gen_random_uuid(),
  action     text not null check (action in ('create', 'update', 'delete')),
  entity     text not null,
  name       text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists activity_log_created_idx on activity_log (created_at desc);
-- إن كان الجدول موجوداً من قبل بدون نوع "offers": نحدّث القيد (آمن للإعادة)
alter table activity_log drop constraint if exists activity_log_entity_check;
alter table activity_log add constraint activity_log_entity_check
  check (entity in ('products', 'categories', 'slides', 'branches', 'offers', 'settings'));

-- صف واحد فقط لإعدادات المحل
create table if not exists store (
  id         int primary key default 1 check (id = 1),
  store_name text not null default 'سنتر اياد ابو غالي',
  tagline    text not null default '',
  whatsapp   text not null default '',
  phone      text not null default '',
  facebook   text not null default '',
  instagram  text not null default '',
  address    text not null default '',
  hours      text not null default ''
);

-- الشريط المتحرك أعلى الموقع: نصه، وهل يظهر
alter table store add column if not exists announcement text not null default '';
alter table store add column if not exists announcement_on boolean not null default false;

-- رقما هاتف إضافيان (الأول هو phone)
alter table store add column if not exists phone2 text not null default '';
alter table store add column if not exists phone3 text not null default '';

-- 3) الأمان: الزائر يقرأ فقط، والكتابة عبر مفتاح الخدمة من الخادم
alter table category enable row level security;
alter table product  enable row level security;
alter table slide    enable row level security;
alter table store    enable row level security;
alter table branch   enable row level security;
alter table product_color enable row level security;
alter table product_inventory enable row level security;
alter table offer enable row level security;
alter table offer_product enable row level security;
alter table activity_log enable row level security; -- بدون سياسة قراءة = الزائر لا يراه

drop policy if exists "public read" on category;
drop policy if exists "public read" on product;
drop policy if exists "public read" on slide;
drop policy if exists "public read" on store;
drop policy if exists "public read" on branch;
drop policy if exists "public read" on product_color;
drop policy if exists "public read" on product_inventory;
drop policy if exists "public read" on offer;
drop policy if exists "public read" on offer_product;
create policy "public read" on category for select to anon, authenticated using (true);
create policy "public read" on product  for select to anon, authenticated using (true);
create policy "public read" on slide    for select to anon, authenticated using (true);
create policy "public read" on store    for select to anon, authenticated using (true);
create policy "public read" on branch   for select to anon, authenticated using (true);
create policy "public read" on product_color for select to anon, authenticated using (true);
create policy "public read" on product_inventory for select to anon, authenticated using (true);
create policy "public read" on offer for select to anon, authenticated using (true);
create policy "public read" on offer_product for select to anon, authenticated using (true);

grant select on category, product, slide, store, branch, product_color, product_inventory, offer, offer_product to anon, authenticated;
grant all    on category, product, slide, store, branch, product_color, product_inventory, offer, offer_product, activity_log to service_role;

-- 4) مخزن صور الموديلات (عام للقراءة)
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

-- 5) بيانات تجريبية (تُدخل فقط إذا كانت الجداول فارغة). استبدلها بموديلات المحل الحقيقية.
do $$
begin
  if not exists (select 1 from category) then
    insert into category (name, position) values
      ('عبايات', 1), ('جلابيات', 2), ('أطقم', 3), ('اسواريهات', 4), ('بلايز', 5);

    insert into product (name, category_id, price, old_price, sizes, description, is_new, season, created_at)
    select v.name, c.id, v.price, v.old_price, v.sizes, v.description, v.is_new, v.season,
           now() - make_interval(days => v.n)
    from (values
      ('عباية كريب سوداء',        'عبايات',     249::float8, null::float8, array['52','54','56','58','60'], 'عباية كريب بقصّة واسعة وأكمام مريحة للاستعمال اليومي.',  false, 'all',    1),
      ('عباية مطرزة الأكمام',     'عبايات',     329,         389,          array['52','54','56','58','60'], 'عباية بتطريز ناعم على الأكمام والصدر.',                      false, 'all',    2),
      ('عباية صوف شتوية مبطنة',   'عبايات',     359,         null,         array['52','54','56','58','60'], 'قماش صوف دافئ مع بطانة، يدفّي في البرد بدون ثقل.',          true,  'winter', 3),
      ('عباية كتان صيفية',        'عبايات',     219,         null,         array['52','54','56','58','60'], 'كتان خفيف يسمح بالتهوية في الأيام الحارة.',                  true,  'summer', 4),
      ('جلابية قطن مطبوعة',       'جلابيات',    189,         null,         array['S','M','L','XL'],         'جلابية قطن بطبعة هادئة وجيوب جانبية.',                        false, 'summer', 5),
      ('جلابية مخمل شتوية',       'جلابيات',    279,         null,         array['S','M','L','XL'],         'مخمل ناعم بأكمام طويلة وياقة مرتفعة.',                        true,  'winter', 6),
      ('جلابية سادة بسحاب',       'جلابيات',    199,         239,          array['S','M','L','XL'],         'جلابية سادة بسحاب أمامي وقصّة عملية.',                        false, 'all',    7),
      ('طقم تونيك وبنطلون',       'أطقم',       229,         null,         array['S','M','L','XL'],         'تونيك طويل مع بنطلون واسع من نفس القماش.',                    false, 'all',    8),
      ('طقم ثلاث قطع شتوي',       'أطقم',       299,         null,         array['S','M','L','XL'],         'جاكيت وبلوزة وتنورة من قماش دافئ.',                           true,  'winter', 9),
      ('طقم لينن صيفي',           'أطقم',       209,         249,          array['S','M','L','XL'],         'لينن خفيف بلون فاتح مناسب للصيف.',                            false, 'summer', 10),
      ('اسواريه ساتان بأكمام',    'اسواريهات',  399,         null,         array['S','M','L','XL'],         'ساتان لامع بقصّة محتشمة وأكمام طويلة.',                       true,  'all',    11),
      ('اسواريه مخمل طويل',       'اسواريهات',  449,         null,         array['S','M','L','XL'],         'مخمل فاخر لمناسبات الشتاء.',                                  false, 'winter', 12),
      ('اسواريه شيفون مطرز',      'اسواريهات',  429,         499,          array['S','M','L','XL'],         'شيفون مطرز بطبقات خفيفة للمناسبات الصيفية.',                  false, 'summer', 13),
      ('بلوزة شيفون واسعة',       'بلايز',      89,          null,         array['S','M','L','XL'],         'بلوزة شيفون بقصّة واسعة وأكمام طويلة.',                       false, 'summer', 14),
      ('بلوزة صوف بياقة',         'بلايز',      119,         null,         array['S','M','L','XL'],         'صوف ناعم بياقة عالية.',                                       true,  'winter', 15),
      ('بلوزة ساتان بكشكش',       'بلايز',      99,          125,          array['S','M','L','XL'],         'بلوزة ساتان بكشكش عند الأكمام.',                              false, 'all',    16)
    ) as v(name, cat, price, old_price, sizes, description, is_new, season, n)
    join category c on c.name = v.cat;

    insert into slide (tag, title, subtitle, cta, target, theme, position) values
      ('وصل حديثاً', 'عبايات وجلابيات بتصاميم جديدة', 'قصّات محتشمة وأقمشة مريحة تناسب كل المناسبات.', 'تصفّح الموديلات', '#products', 'forest', 1),
      ('تشكيلة الشتاء', 'دفء وأناقة مع عبايات وأطقم الشتاء', 'أقمشة صوف ومخمل مبطّنة بتدفّي بدون ثقل.', 'شاهد الشتوي', '#products', 'ink', 2),
      ('للمناسبات', 'اسواريهات بتطريز وساتان وشيفون', 'أكمام طويلة وقصّات محتشمة لإطلالة مميزة.', 'شاهد الاسواريهات', '#products', 'gold', 3);
  end if;
end $$;

-- فروع تجريبية بإحداثيات تقريبية فقط: عدّل الموقع الدقيق لكل فرع من لوحة الأدمن
insert into branch (name, details, lat, lng, created_at)
select v.name, v.details, v.lat, v.lng, now() - make_interval(secs => v.n)
from (values
  ('الرمال',       'مقابل كافي لانوفا', 31.523::float8, 34.442::float8, 3),
  ('عمر المختار', 'بعد سوق العملة',    31.517,         34.456,         2),
  ('النصيرات',    'مقابل برج الساعة',  31.447,         34.393,         1)
) as v(name, details, lat, lng, n)
where not exists (select 1 from branch);

-- مخزون تجريبي لأربعة موديلات (الباقي بلا مخزون مسجّل = متوفر). عدّله من لوحة الأدمن.
insert into product_inventory (product_id, branch_id, size, quantity)
select p.id, b.id, v.size, v.qty
from (values
  ('عباية مطرزة الأكمام', 'الرمال', '52', 3),
  ('عباية مطرزة الأكمام', 'الرمال', '54', 2),
  ('عباية مطرزة الأكمام', 'الرمال', '56', 1),
  ('عباية مطرزة الأكمام', 'الرمال', '58', 0),
  ('عباية مطرزة الأكمام', 'الرمال', '60', 0),
  ('عباية مطرزة الأكمام', 'عمر المختار', '52', 2),
  ('عباية مطرزة الأكمام', 'عمر المختار', '54', 0),
  ('عباية مطرزة الأكمام', 'عمر المختار', '56', 0),
  ('عباية مطرزة الأكمام', 'عمر المختار', '58', 0),
  ('عباية مطرزة الأكمام', 'عمر المختار', '60', 0),
  ('جلابية سادة بسحاب', 'الرمال', 'S', 0),
  ('جلابية سادة بسحاب', 'الرمال', 'M', 2),
  ('جلابية سادة بسحاب', 'الرمال', 'L', 4),
  ('جلابية سادة بسحاب', 'الرمال', 'XL', 3),
  ('جلابية سادة بسحاب', 'عمر المختار', 'S', 0),
  ('جلابية سادة بسحاب', 'عمر المختار', 'M', 1),
  ('جلابية سادة بسحاب', 'عمر المختار', 'L', 0),
  ('جلابية سادة بسحاب', 'عمر المختار', 'XL', 2),
  ('جلابية سادة بسحاب', 'النصيرات', 'S', 0),
  ('جلابية سادة بسحاب', 'النصيرات', 'M', 0),
  ('جلابية سادة بسحاب', 'النصيرات', 'L', 3),
  ('جلابية سادة بسحاب', 'النصيرات', 'XL', 1),
  ('اسواريه مخمل طويل', 'الرمال', 'S', 0),
  ('اسواريه مخمل طويل', 'الرمال', 'M', 0),
  ('اسواريه مخمل طويل', 'الرمال', 'L', 0),
  ('اسواريه مخمل طويل', 'الرمال', 'XL', 0),
  ('اسواريه ساتان بأكمام', 'الرمال', 'S', 3),
  ('اسواريه ساتان بأكمام', 'الرمال', 'M', 2),
  ('اسواريه ساتان بأكمام', 'الرمال', 'L', 2),
  ('اسواريه ساتان بأكمام', 'الرمال', 'XL', 1),
  ('اسواريه ساتان بأكمام', 'عمر المختار', 'S', 2),
  ('اسواريه ساتان بأكمام', 'عمر المختار', 'M', 2),
  ('اسواريه ساتان بأكمام', 'عمر المختار', 'L', 1),
  ('اسواريه ساتان بأكمام', 'عمر المختار', 'XL', 2)
) as v(product_name, branch_name, size, qty)
join product p on p.name = v.product_name
join branch  b on b.name = v.branch_name
where not exists (select 1 from product_inventory);

-- ============================================================
-- حساب الأدمن: كلمة المرور مشفّرة (scrypt) تُحفظ هنا بعد تغييرها من لوحة الأدمن.
-- سرّي تماماً: لا سياسة قراءة ولا صلاحية للزائر. يصل إليه الخادم فقط بمفتاح service_role
-- ============================================================
create table if not exists admin_credential (
  id int primary key default 1 check (id = 1), -- صف واحد فقط
  password_hash text not null,
  session_version int not null default 1,       -- يرتفع عند تغيير كلمة المرور فتسقط الجلسات القديمة
  updated_at timestamptz not null default now()
);
alter table admin_credential enable row level security;
revoke all on admin_credential from anon, authenticated;
grant all on admin_credential to service_role;

-- عرض تجريبي على الموديلات الشتوية، ينتهي بعد 20 يوماً. احذفه أو عدّله من الأدمن
insert into offer (title, description, discount, starts_at, ends_at)
select 'عروض الشتاء', 'خصم على عبايات وجلابيات وأطقم الشتاء لفترة محدودة.', 15, now() - interval '1 day', now() + interval '20 days'
where not exists (select 1 from offer);

insert into offer_product (offer_id, product_id)
select o.id, p.id from offer o join product p on p.season = 'winter'
where o.title = 'عروض الشتاء' and not exists (select 1 from offer_product);

insert into store (id, store_name, tagline, whatsapp, phone, phone2, phone3, facebook, instagram, hours, announcement, announcement_on)
values (
  1, 'سنتر اياد ابو غالي',
  'عبايات وجلابيات وأطقم واسواريهات وبلايز نسائية، صيفي وشتوي',
  '972597911191', '+972 59 791 1191', '+972 59 898 5888', '0599417651',
  'https://www.facebook.com/share/18UhsqwHbR/?mibextid=wwXIfr',
  'https://www.instagram.com/abo_ghalystore?exln=bjVqN256Z3p6eXVz&utm_source=qr',
  'يومياً ما عدا الجمعة، من 9:30 صباحاً حتى 7:00 مساءً',
  '', false
)
on conflict (id) do nothing;

-- عدّاد طلبات/استفسارات واتساب (انظر supabase/order-requests.sql)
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

-- اقتراحات الزبائن من «من نحن» (انظر supabase/suggestions.sql)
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
