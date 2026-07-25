type WorkflowStep = {
  title: string;
  status: string;
  description: string;
};

export function BillingWorkflow({ steps }: Readonly<{ steps: WorkflowStep[] }>) {
  return (
    <section className="rounded border border-stone-300 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">This month</h2>
          <p className="mt-1 text-sm text-slate-600">Manual billing workflow</p>
        </div>
        <span className="rounded bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-800">Mock</span>
      </div>

      <ol className="mt-5 space-y-4">
        {steps.map((step, index) => (
          <li key={step.title} className="grid grid-cols-[32px_1fr] gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-slate-900 text-sm font-semibold text-white">
              {index + 1}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-950">{step.title}</h3>
                <span className="rounded bg-stone-100 px-2 py-1 text-xs font-medium text-slate-600">
                  {step.status}
                </span>
              </div>
              <p className="mt-1 text-sm leading-6 text-slate-600">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
