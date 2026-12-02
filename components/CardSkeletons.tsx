// هياكل تحميل بنفس أبعاد العناصر الفعلية حتى لا تقفز الصفحة عند وصول المحتوى
export function HeaderSkeleton() {
  return <div aria-hidden className="h-16 border-b border-line bg-paper" />;
}

export function CardGridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <ul aria-hidden className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="skeleton aspect-4/5 rounded-none" />
          <div className="space-y-2 p-3">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-4 w-1/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}
