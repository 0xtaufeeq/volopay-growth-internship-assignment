import { Skeleton } from "@/components/ui/skeleton";

// Shown while the page's content is on its way. It has the page's own shape, so nothing jumps when the content lands.
export default function Loading() {
  return (
    <main id="main" className="mx-auto w-full max-w-[780px] px-5 pb-24 pt-10" aria-busy="true">
      <p className="sr-only" role="status">
        Loading
      </p>
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="mt-3 h-10 w-1/2" />
      <Skeleton className="mt-5 h-5 w-full max-w-xl" />
      <div className="mt-10 grid gap-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-44 w-full rounded-[14px]" />
        ))}
      </div>
    </main>
  );
}
