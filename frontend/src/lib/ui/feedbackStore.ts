export type ToastTone = "success" | "error" | "warning" | "info";

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
};

export type ToastMessage = Required<Pick<ToastInput, "title" | "tone">> & {
  id: string;
  description?: string;
};

type ToastListener = (toast: ToastMessage) => void;
type ApiActivityListener = (pendingRequests: number) => void;

const toastListeners = new Set<ToastListener>();
const apiActivityListeners = new Set<ApiActivityListener>();
let pendingRequests = 0;

export const toastStore = {
  publish(input: ToastInput): void {
    const toast: ToastMessage = {
      id: crypto.randomUUID(),
      title: input.title,
      description: input.description,
      tone: input.tone ?? "info",
    };

    toastListeners.forEach((listener) => listener(toast));
  },

  subscribe(listener: ToastListener): () => void {
    toastListeners.add(listener);
    return () => toastListeners.delete(listener);
  },
};

export const apiActivity = {
  start(): () => void {
    pendingRequests += 1;
    notifyApiActivity();

    let finished = false;
    return () => {
      if (finished) {
        return;
      }

      finished = true;
      pendingRequests = Math.max(0, pendingRequests - 1);
      notifyApiActivity();
    };
  },

  subscribe(listener: ApiActivityListener): () => void {
    apiActivityListeners.add(listener);
    listener(pendingRequests);
    return () => apiActivityListeners.delete(listener);
  },
};

function notifyApiActivity(): void {
  apiActivityListeners.forEach((listener) => listener(pendingRequests));
}
