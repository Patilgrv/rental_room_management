const workflowItems = [
  "Create rooms and tenancies",
  "Enter monthly meter readings",
  "Preview and issue invoices",
  "Record payments and balances",
];

export default function Home() {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

  return (
    <main className="min-h-screen bg-[#f7f7f4] px-6 py-8 text-[#1f2933]">
      <section className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="border-b border-[#d8d6ce] pb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#0f766e]">M0 Foundation</p>
          <h1 className="mt-3 text-4xl font-semibold">Rental Room Manager</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[#4b5563]">
            A practical owner workspace for room setup, monthly readings, invoices, payments,
            and outstanding balances.
          </p>
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          {workflowItems.map((item) => (
            <div key={item} className="rounded border border-[#d8d6ce] bg-white p-5">
              <h2 className="text-lg font-medium">{item}</h2>
              <p className="mt-2 text-sm leading-6 text-[#5f6b76]">
                This workflow will be implemented after the foundation proves the app can boot
                and communicate with the backend.
              </p>
            </div>
          ))}
        </div>

        <footer className="border-t border-[#d8d6ce] pt-4 text-sm text-[#4b5563]">
          API base URL: <code className="font-mono">{apiBaseUrl}</code>
        </footer>
      </section>
    </main>
  );
}
