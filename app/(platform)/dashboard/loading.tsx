export default function DashboardLoading() {
  return (
    <div aria-label="Loading dashboard" aria-busy="true" className="mx-auto grid w-full max-w-7xl animate-pulse gap-7 pb-10">
      <div className="space-y-3"><div className="h-3 w-36 rounded-full bg-neutral-200"/><div className="h-9 w-72 max-w-full rounded-lg bg-neutral-200"/><div className="h-4 w-[28rem] max-w-full rounded-full bg-neutral-100"/></div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid content-start gap-5">
          <div className="grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((key) => <div key={key} className="h-28 rounded-2xl bg-neutral-100"/>)}</div>
          <div className="h-64 rounded-2xl bg-neutral-50"/>
          <div className="h-64 rounded-2xl bg-neutral-50"/>
        </div>
        <div className="h-80 rounded-2xl bg-neutral-900"/>
      </div>
    </div>
  );
}
