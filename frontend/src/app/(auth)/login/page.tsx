import { LoginForm } from "@/features/auth/components/LoginForm";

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
        <LoginForm />
      </section>
    </main>
  );
}
