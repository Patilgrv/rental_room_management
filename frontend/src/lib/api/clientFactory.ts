import { createApiClient as createClient } from "@/lib/api/client";
import type { ApiClient } from "@/lib/api/client";

export function createApiClient(): ApiClient {
  return createClient(getApiBaseUrl());
}

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
}
