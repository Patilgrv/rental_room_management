"use client";

import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  apiActivity,
  toastStore,
  type ToastInput,
  type ToastMessage,
  type ToastTone,
} from "@/lib/ui/feedbackStore";

type ToastContextValue = {
  showToast(input: ToastInput): void;
  success(title: string, description?: string): void;
  error(title: string, description?: string): void;
  warning(title: string, description?: string): void;
  info(title: string, description?: string): void;
};

const ToastContext = createContext<ToastContextValue | null>(null);
const toastDurationMs = 4500;

export function AppFeedbackProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingRequests, setPendingRequests] = useState(0);

  useEffect(() => {
    return toastStore.subscribe((toast) => {
      setToasts((current) => [toast, ...current].slice(0, 4));
      window.setTimeout(() => removeToast(toast.id), toastDurationMs);
    });
  }, []);

  useEffect(() => apiActivity.subscribe(setPendingRequests), []);

  const showToast = useCallback((input: ToastInput) => {
    toastStore.publish(input);
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success: (title, description) => showToast({ title, description, tone: "success" }),
      error: (title, description) => showToast({ title, description, tone: "error" }),
      warning: (title, description) => showToast({ title, description, tone: "warning" }),
      info: (title, description) => showToast({ title, description, tone: "info" }),
    }),
    [showToast],
  );

  function removeToast(toastId: string) {
    setToasts((current) => current.filter((toast) => toast.id !== toastId));
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      <GlobalApiLoader active={pendingRequests > 0} />
      <ToastViewport toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside AppFeedbackProvider");
  }

  return context;
}

function GlobalApiLoader({ active }: Readonly<{ active: boolean }>) {
  return (
    <div
      className={[
        "fixed left-0 right-0 top-0 z-[70] h-1 bg-transparent transition-opacity",
        active ? "opacity-100" : "pointer-events-none opacity-0",
      ].join(" ")}
      aria-hidden={!active}
    >
      <div className="h-full w-full overflow-hidden bg-teal-100">
        <div className="h-full w-1/3 animate-[api-loader_1s_ease-in-out_infinite] bg-teal-700" />
      </div>
    </div>
  );
}

function ToastViewport({
  onDismiss,
  toasts,
}: Readonly<{
  onDismiss: (toastId: string) => void;
  toasts: ToastMessage[];
}>) {
  return (
    <div className="fixed right-4 top-5 z-[80] flex w-[min(420px,calc(100vw-2rem))] flex-col gap-3">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={() => onDismiss(toast.id)} />
      ))}
    </div>
  );
}

function ToastCard({
  onDismiss,
  toast,
}: Readonly<{
  onDismiss: () => void;
  toast: ToastMessage;
}>) {
  return (
    <div
      className={[
        "rounded border bg-white p-4 shadow-lg",
        toneBorderClass(toast.tone),
      ].join(" ")}
      role={toast.tone === "error" ? "alert" : "status"}
    >
      <div className="flex gap-3">
        <span
          className={[
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold",
            toneIconClass(toast.tone),
          ].join(" ")}
          aria-hidden="true"
        >
          {toneSymbol(toast.tone)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-950">{toast.title}</p>
          {toast.description ? (
            <p className="mt-1 text-sm leading-5 text-slate-600">{toast.description}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="h-7 w-7 rounded text-lg leading-none text-slate-400 hover:bg-stone-100 hover:text-slate-700"
          aria-label="Dismiss notification"
        >
          x
        </button>
      </div>
    </div>
  );
}

function toneBorderClass(tone: ToastTone): string {
  const classes = {
    success: "border-teal-200",
    error: "border-red-200",
    warning: "border-amber-200",
    info: "border-sky-200",
  };

  return classes[tone];
}

function toneIconClass(tone: ToastTone): string {
  const classes = {
    success: "bg-teal-100 text-teal-800",
    error: "bg-red-100 text-red-800",
    warning: "bg-amber-100 text-amber-900",
    info: "bg-sky-100 text-sky-800",
  };

  return classes[tone];
}

function toneSymbol(tone: ToastTone): string {
  const symbols = {
    success: "✓",
    error: "!",
    warning: "!",
    info: "i",
  };

  return symbols[tone];
}
