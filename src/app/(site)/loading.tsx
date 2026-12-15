export default function SiteLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-64 w-full rounded-[1.8rem] md:h-80" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-20 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-52 rounded-3xl" />
        ))}
      </div>
    </div>
  )
}
