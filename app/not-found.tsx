import Link from "next/link";

// تظهر عند فتح رابط غير موجود، أو عند notFound() في صفحة الموديل
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="font-display text-4xl font-bold text-forest">
          الصفحة غير موجودة
        </h1>
        <p className="mt-3 text-muted">
          يمكن الموديل انحذف أو الرابط غير صحيح.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-forest px-6 py-3 text-sm font-semibold text-paper transition hover:bg-ink"
        >
          العودة للرئيسية
        </Link>
      </div>
    </main>
  );
}
