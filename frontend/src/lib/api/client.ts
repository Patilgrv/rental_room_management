import axios, { AxiosError, AxiosHeaders, type AxiosInstance, type AxiosRequestConfig } from "axios";

import { ApiError } from "@/lib/api/errors";
import { tokenStorage } from "@/lib/auth/tokenStorage";
import { apiActivity } from "@/lib/ui/feedbackStore";

type RequestOptions = {
  headers?: AxiosRequestConfig["headers"];
};

export type ApiClient = {
  get<TResponse>(endpoint: string, options?: RequestOptions): Promise<TResponse>;

  postJson<TRequest, TResponse>(
    endpoint: string,
    payload: TRequest,
    options?: RequestOptions,
  ): Promise<TResponse>;

  patchJson<TRequest, TResponse>(
    endpoint: string,
    payload: TRequest,
    options?: RequestOptions,
  ): Promise<TResponse>;

  postMultipart<TResponse>(
    endpoint: string,
    formData: FormData,
    options?: RequestOptions,
  ): Promise<TResponse>;

  postForm<TResponse>(
    endpoint: string,
    formData: URLSearchParams,
    options?: RequestOptions,
  ): Promise<TResponse>;
};

export function createApiClient(baseUrl: string): ApiClient {
  const http = axios.create({
    baseURL: baseUrl,
  });

  attachAuthInterceptor(http);

  async function get<TResponse>(
    endpoint: string,
    options: RequestOptions = {},
  ): Promise<TResponse> {
    const finishRequest = apiActivity.start();

    try {
      const response = await http.get<TResponse>(endpoint, { headers: options.headers });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    } finally {
      finishRequest();
    }
  }

  async function postJson<TRequest, TResponse>(
    endpoint: string,
    payload: TRequest,
    options: RequestOptions = {},
  ): Promise<TResponse> {
    const finishRequest = apiActivity.start();

    try {
      const response = await http.post<TResponse>(endpoint, payload, {
        headers: options.headers,
      });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    } finally {
      finishRequest();
    }
  }

  async function patchJson<TRequest, TResponse>(
    endpoint: string,
    payload: TRequest,
    options: RequestOptions = {},
  ): Promise<TResponse> {
    const finishRequest = apiActivity.start();

    try {
      const response = await http.patch<TResponse>(endpoint, payload, {
        headers: options.headers,
      });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    } finally {
      finishRequest();
    }
  }

  async function postForm<TResponse>(
    endpoint: string,
    formData: URLSearchParams,
    options: RequestOptions = {},
  ): Promise<TResponse> {
    const finishRequest = apiActivity.start();

    try {
      const response = await http.post<TResponse>(endpoint, formData, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          ...options.headers,
        },
      });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    } finally {
      finishRequest();
    }
  }

  async function postMultipart<TResponse>(
    endpoint: string,
    formData: FormData,
    options: RequestOptions = {},
  ): Promise<TResponse> {
    const finishRequest = apiActivity.start();

    try {
      const response = await http.post<TResponse>(endpoint, formData, {
        headers: options.headers,
      });
      return response.data;
    } catch (error) {
      throw toApiError(error);
    } finally {
      finishRequest();
    }
  }

  return {
    get,
    patchJson,
    postJson,
    postMultipart,
    postForm,
  };
}

function attachAuthInterceptor(http: AxiosInstance): void {
  http.interceptors.request.use((config) => {
    const token = tokenStorage.getAccessToken();

    if (!token) {
      return config;
    }

    const headers = AxiosHeaders.from(config.headers);
    headers.set("Authorization", `Bearer ${token}`);

    return {
      ...config,
      headers,
    };
  });
}

function toApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return new ApiError("Something went wrong. Please try again.", 0, error);
  }

  return axiosErrorToApiError(error);
}

function axiosErrorToApiError(error: AxiosError): ApiError {
  const status = error.response?.status ?? 0;
  const fallbackMessage = status > 0 ? `Request failed with status ${status}` : error.message;
  const responseData = error.response?.data;

  if (hasStringDetail(responseData)) {
    return new ApiError(responseData.detail, status, responseData);
  }

  return new ApiError(fallbackMessage, status, responseData);
}

function hasStringDetail(value: unknown): value is { detail: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "detail" in value &&
    typeof value.detail === "string"
  );
}
