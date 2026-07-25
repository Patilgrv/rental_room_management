type PlaceholderPageProps = {
  title: string;
  description: string;
  items: string[];
};

export function PlaceholderPage({ title, description, items }: Readonly<PlaceholderPageProps>) {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Workspace</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
      </header>

      <section className="rounded border border-stone-300 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-950">Planned fields</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item} className="rounded border border-stone-200 bg-stone-50 px-4 py-3">
              <p className="text-sm font-medium text-slate-800">{item}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
