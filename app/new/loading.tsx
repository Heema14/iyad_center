import { CardGridSkeleton, HeaderSkeleton } from "@/components/CardSkeletons";

export default function Loading() {
  return (
    <div role="status" aria-label="جاري التحميل">
      <HeaderSkeleton />
      <main className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <div aria-hidden className="skeleton h-10 w-56" />
        <CardGridSkeleton />
        <span className="sr-only">جاري التحميل...</span>
      </main>
    </div>
  );
}
