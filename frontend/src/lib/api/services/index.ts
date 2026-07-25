import { createApiClient } from "@/lib/api/clientFactory";
import { createAuthService } from "@/lib/api/services/authService";
import { createPersonService } from "@/lib/api/services/personService";
import { createPropertyService } from "@/lib/api/services/propertyService";
import { createRoomService } from "@/lib/api/services/roomService";
import { createTenancyService } from "@/lib/api/services/tenancyService";

const apiClient = createApiClient();

export const authService = createAuthService(apiClient);
export const personService = createPersonService(apiClient);
export const propertyService = createPropertyService(apiClient);
export const roomService = createRoomService(apiClient);
export const tenancyService = createTenancyService(apiClient);
