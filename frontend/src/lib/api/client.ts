import { ApiError } from "@/lib/api/errors";

type RequestOptions = {
  token?: string;
  headers?: HeadersInit;
};

type RequestConfig = RequestInit & RequestOptions;

export type ApiClient = {
  get<TResponse>(endpoint: string, options?: RequestOptions): Promise<TResponse>;
  
  postForm<TResponse>(
    endpoint: string,
    formData: URLSearchParams,
    options?: RequestOptions,
  ): Promise<TResponse>;
};

export function createApiClient(baseUrl: string): ApiClient {
  async function postForm<TResponse>(
    endpoint: string,
    formData: URLSearchParams,
    options: RequestOptions = {},
  ): Promise<TResponse> {
    return request<TResponse>(endpoint, {
      method: "POST",
      body: formData,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        ...options.headers,
      },
      token: options.token,
    });
  }

  async function get<TResponse>(
    endpoint: string,
    options: RequestOptions = {},
  ): Promise<TResponse> {
    return request<TResponse>(endpoint, {
      method: "GET",
      token: options.token,
      headers: options.headers,
    });
  }

  async function request<TResponse>(endpoint: string, options: RequestConfig): Promise<TResponse> {
    const headers = new Headers(options.headers);

    if (options.token) {
      headers.set("Authorization", `Bearer ${options.token}`);
    }

    const response = await fetch(buildUrl(endpoint), {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw await toApiError(response);
    }

    return response.json() as Promise<TResponse>;
  }

  async function toApiError(response: Response): Promise<ApiError> {
    const fallbackMessage = `Request failed with status ${response.status}`;

    try {
      const body = (await response.json()) as { detail?: unknown };
      const message = typeof body.detail === "string" ? body.detail : fallbackMessage;
      return new ApiError(message, response.status, body);
    } catch {
      return new ApiError(fallbackMessage, response.status);
    }
  }

  function buildUrl(endpoint: string): string {
    return `${baseUrl}${endpoint}`;
  }

  return {
    get,
    postForm,
  };
}
