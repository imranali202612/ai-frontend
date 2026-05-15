import { Skeleton } from "@/components/ui/skeleton";

export default function AdminUsersLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 border-b border-border/60 pb-5">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-4 w-96" />
      </div>
      <div className="rounded-xl border border-border/60 p-4">
        <div className="mb-4 flex items-center justify-between">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-md" />
          ))}
        </div>
      </div>
    </div>
  );
}
