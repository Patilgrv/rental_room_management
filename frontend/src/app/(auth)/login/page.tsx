import Link from "next/link";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-stone-100 text-slate-900 lg:grid-cols-[1fr_440px]">
      <section className="hidden border-r border-stone-300 bg-slate-900 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-300">
            Rental Room Manager
          </p>
          <h1 className="mt-5 max-w-xl text-4xl font-semibold leading-tight">
            Monthly billing without spreadsheet drift.
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-6 text-slate-300">
            Manage rooms, tenancies, readings, invoice previews, and payment follow-ups from one
            owner workspace.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="border border-slate-700 p-4">
            <p className="text-2xl font-semibold">3</p>
            <p className="mt-1 text-slate-300">Seed rooms</p>
          </div>
          <div className="border border-slate-700 p-4">
            <p className="text-2xl font-semibold">0</p>
            <p className="mt-1 text-slate-300">Open invoices</p>
          </div>
          <div className="border border-slate-700 p-4">
            <p className="text-2xl font-semibold">M2</p>
            <p className="mt-1 text-slate-300">Billing stage</p>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-10">
        <form className="w-full max-w-sm rounded border border-stone-300 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Owner login</p>
          <h2 className="mt-3 text-2xl font-semibold">Sign in</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Static form for now. Backend authentication will be wired in the next frontend step.
          </p>

          <label className="mt-6 block text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue="owner@example.com"
            className="mt-2 h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
          />

          <label className="mt-4 block text-sm font-medium" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            defaultValue="change-me-owner-password"
            className="mt-2 h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
          />

          <Link
            href="/dashboard"
            className="mt-6 flex h-11 w-full items-center justify-center rounded bg-teal-700 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Sign in
          </Link>

          <p className="mt-4 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
            Demo navigation only. This button routes to the dashboard without storing a token.
          </p>
        </form>
      </section>
    </main>
  );
}
