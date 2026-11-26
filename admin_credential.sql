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
