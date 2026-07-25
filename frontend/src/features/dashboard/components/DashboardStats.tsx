type Stat = {
  label: string;
  value: string;
  detail: string;
};

export function DashboardStats({ stats }: Readonly<{ stats: Stat[] }>) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded border border-stone-300 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">{stat.label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{stat.value}</p>
          <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
        </div>
      ))}
    </section>
  );
}
