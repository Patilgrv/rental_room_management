import Link from "next/link";
import type { ReactNode } from "react";

import { SidebarNav } from "@/components/layout/SidebarNav";

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="min-h-screen bg-stone-100 text-slate-900">
      <div className="grid min-h-screen lg:grid-cols-[260px_1fr]">
        <aside className="hidden border-r border-stone-300 bg-white lg:block">
          <SidebarNav />
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="flex h-16 items-center justify-between border-b border-stone-300 bg-white px-4 lg:px-6">
            <div>
              <p className="text-sm font-semibold text-slate-950">Rental Room Manager</p>
              <p className="text-xs text-slate-500">Static frontend prototype</p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="rounded border border-stone-300 px-3 py-2 text-sm font-medium hover:bg-stone-50"
              >
                Login
              </Link>
              <div className="flex h-9 w-9 items-center justify-center rounded bg-teal-700 text-sm font-semibold text-white">
                GP
              </div>
            </div>
          </header>

          <div className="border-b border-stone-300 bg-white px-4 py-3 lg:hidden">
            <SidebarNav compact />
          </div>

          <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
