export default function ProductSkeleton({ count = 6 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass overflow-hidden rounded-3xl">
          <div className="skeleton aspect-square" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-4 w-1/3 rounded" />
            <div className="skeleton h-10 w-full rounded-full" />
          </div>
        </div>
      ))}
    </>
  );
}
