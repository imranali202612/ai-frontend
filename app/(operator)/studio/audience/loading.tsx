import { Skeleton } from "@/components/ui/skeleton";

export default function AudienceLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 border-b border-border/60 pb-5">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-[28rem]" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-[640px] w-full rounded-xl" />
    </div>
  );
}
