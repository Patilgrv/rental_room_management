"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { authService } from "@/lib/api/services";
import { tokenStorage } from "@/lib/auth/tokenStorage";
import type { CurrentUserResponse } from "@/types/api/auth";

type AuthState =
  | { status: "checking"; user: null }
  | { status: "authenticated"; user: CurrentUserResponse }
  | { status: "unauthenticated"; user: null };

export function AuthGuard({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const [authState, setAuthState] = useState<AuthState>({ status: "checking", user: null });

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const token = tokenStorage.getAccessToken();

      if (!token) {
        setAuthState({ status: "unauthenticated", user: null });
        router.replace("/login");
        return;
      }

      try {
        const user = await authService.getCurrentUser(token);
        if (active) {
          setAuthState({ status: "authenticated", user });
        }
      } catch {
        tokenStorage.clearAccessToken();
        if (active) {
          setAuthState({ status: "unauthenticated", user: null });
          router.replace("/login");
        }
      }
    }

    void verifySession();

    return () => {
      active = false;
    };
  }, [router]);

  if (authState.status === "checking") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-100 px-6 text-slate-900">
        <section className="w-full max-w-sm rounded border border-stone-300 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
            Checking session
          </p>
          <h1 className="mt-3 text-xl font-semibold">Verifying your login</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The frontend is calling <code className="font-mono">/auth/me</code> with the stored
            access token.
          </p>
        </section>
      </main>
    );
  }

  if (authState.status !== "authenticated") {
    return null;
  }

  return children;
}
