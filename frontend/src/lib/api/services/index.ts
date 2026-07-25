import { createApiClient } from "@/lib/api/clientFactory";
import { createAuthService } from "@/lib/api/services/authService";

const apiClient = createApiClient();

export const authService = createAuthService(apiClient);
