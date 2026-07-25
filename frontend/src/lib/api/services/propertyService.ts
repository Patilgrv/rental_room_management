import type { ApiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { PropertyCreateRequest, PropertyResponse } from "@/types/api/property";

export type PropertyService = {
  createProperty(payload: PropertyCreateRequest): Promise<PropertyResponse>;
  listProperties(): Promise<PropertyResponse[]>;
};

export function createPropertyService(apiClient: ApiClient): PropertyService {
  function listProperties(): Promise<PropertyResponse[]> {
    return apiClient.get<PropertyResponse[]>(API_ENDPOINTS.properties.base);
  }

  function createProperty(payload: PropertyCreateRequest): Promise<PropertyResponse> {
    return apiClient.postJson<PropertyCreateRequest, PropertyResponse>(
      API_ENDPOINTS.properties.base,
      payload,
    );
  }

  return {
    createProperty,
    listProperties,
  };
}
