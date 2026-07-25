import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-6 py-10 text-slate-900">
      <section className="w-full max-w-xl rounded border border-stone-300 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Rental Room Manager</p>
        <h1 className="mt-3 text-3xl font-semibold">Owner billing workspace</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Static frontend shell for login, dashboard navigation, room status, and monthly billing
          workflow previews.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Login
          </Link>
          <Link
            href="/dashboard"
            className="rounded border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50"
          >
            Dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
