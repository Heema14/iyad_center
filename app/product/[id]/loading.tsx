import { HeaderSkeleton } from "@/components/CardSkeletons";

export default function Loading() {
  return (
    <div role="status" aria-label="جاري تحميل الموديل">
      <HeaderSkeleton />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div aria-hidden className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="skeleton aspect-4/5 w-full" />
          <div className="space-y-4">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-10 w-3/4" />
            <div className="skeleton h-8 w-40" />
            <div className="skeleton h-20 w-full" />
            <div className="flex gap-2.5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-9 w-9 rounded-full" />
              ))}
            </div>
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-11 w-12" />
              ))}
            </div>
            <div className="skeleton h-12 w-56 rounded-full" />
          </div>
        </div>
        <span className="sr-only">جاري التحميل...</span>
      </main>
    </div>
  );
}
