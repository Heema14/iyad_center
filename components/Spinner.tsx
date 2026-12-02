// دائرة تحميل صغيرة تأخذ لون النص الحالي، تستعمل داخل الأزرار
export default function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`spinner ${className}`} />;
}
