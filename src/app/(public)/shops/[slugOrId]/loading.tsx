import { Skeleton } from "@/components/ui/Skeleton";

export default function ShopDetailLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-52" />
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-10 w-64 rounded-lg" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-96 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
