-- ألوان الشرائح: لم يعد اللون محصوراً بـ forest / ink / gold، بل يقبل أيضاً رمز لون مثل #7a1f3d.
-- نحذف قيد الفحص القديم على عمود theme. التحقق من القيمة يتم في الخادم (lib/validate.ts).
-- آمن للتشغيل أكثر من مرة. شغّله في Supabase (SQL Editor) قبل نشر الكود الجديد.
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
