import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { ApiClient } from "@/lib/api/client";
import type { LoginRequest, TokenResponse } from "@/types/api/auth";

export type AuthService = {
  login(payload: LoginRequest): Promise<TokenResponse>;
};

export function createAuthService(apiClient: ApiClient): AuthService {
  function login(payload: LoginRequest): Promise<TokenResponse> {
    const formData = new URLSearchParams();
    formData.set("username", payload.email);
    formData.set("password", payload.password);

    return apiClient.postForm<TokenResponse>(API_ENDPOINTS.auth.login, formData);
  }

  return {
    login,
  };
}
