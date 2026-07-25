import { createApiClient } from "@/lib/api/clientFactory";
import { createAuthService } from "@/lib/api/services/authService";
import { createPropertyService } from "@/lib/api/services/propertyService";
import { createRoomService } from "@/lib/api/services/roomService";

const apiClient = createApiClient();

export const authService = createAuthService(apiClient);
export const propertyService = createPropertyService(apiClient);
export const roomService = createRoomService(apiClient);
