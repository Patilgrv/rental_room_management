"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/rooms", label: "Rooms" },
  { href: "/people", label: "People" },
  { href: "/tenancies", label: "Tenancies" },
  { href: "/meter-readings", label: "Meter Readings" },
  { href: "/invoices", label: "Invoices" },
  { href: "/settings", label: "Settings" },
];

export function SidebarNav({ compact = false }: Readonly<{ compact?: boolean }>) {
  const pathname = usePathname();

  if (compact) {
    return (
      <nav className="flex gap-2 overflow-x-auto">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "whitespace-nowrap rounded px-3 py-2 text-sm font-medium",
                active ? "bg-teal-700 text-white" : "border border-stone-300 text-slate-700",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-stone-300 px-5 py-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Owner</p>
        <h2 className="mt-2 text-lg font-semibold text-slate-950">Billing Console</h2>
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "rounded px-3 py-2 text-sm font-medium",
                active
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:bg-stone-100 hover:text-slate-950",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
