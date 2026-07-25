"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useState } from "react";

import { getApiErrorMessage } from "@/lib/api/errors";
import { authService } from "@/lib/api/services";
import { tokenStorage } from "@/lib/auth/tokenStorage";

type LoginStatus = "idle" | "loading" | "success" | "error";

export function LoginForm() {
  const router = useRouter();
  const [status, setStatus] = useState<LoginStatus>("idle");
  const [message, setMessage] = useState("Backend authentication is now wired for this form.");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setMessage("Signing in...");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    try {
      const token = await authService.login({ email, password });
      tokenStorage.setAccessToken(token.access_token);
      setStatus("success");
      setMessage("Signed in. Redirecting to dashboard...");
      router.push("/dashboard");
    } catch (error) {
      debugger
      setStatus("error");
      setMessage(getApiErrorMessage(error));
    }
  }

  return (
    <form
      className="w-full max-w-sm rounded border border-stone-300 bg-white p-6 shadow-sm"
      onSubmit={handleSubmit}
    >
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Owner login</p>
      <h2 className="mt-3 text-2xl font-semibold">Sign in</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        The form calls the FastAPI login endpoint and stores the returned access token for this
        prototype.
      </p>

      <label className="mt-6 block text-sm font-medium" htmlFor="email">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        defaultValue="owner@example.com"
        autoComplete="email"
        required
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
        autoComplete="current-password"
        required
        className="mt-2 h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
      />

      <button
        type="submit"
        disabled={status === "loading"}
        className="mt-6 flex h-11 w-full items-center justify-center rounded bg-teal-700 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {status === "loading" ? "Signing in..." : "Sign in"}
      </button>

      <p
        className={[
          "mt-4 rounded border px-3 py-2 text-xs leading-5",
          status === "error"
            ? "border-red-200 bg-red-50 text-red-800"
            : "border-amber-200 bg-amber-50 text-amber-900",
        ].join(" ")}
      >
        {message}
      </p>
    </form>
  );
}
