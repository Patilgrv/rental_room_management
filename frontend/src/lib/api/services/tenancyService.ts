import type { ApiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  OccupantCreateRequest,
  OccupantResponse,
  OccupantUpdateRequest,
  TenancyCreateRequest,
  TenancyEndRequest,
  TenancyResponse,
  TenancyUpdateRequest,
  TenancyWithOccupantsResponse,
} from "@/types/api/tenancy";

export type TenancyService = {
  addOccupant(tenancyId: string, payload: OccupantCreateRequest): Promise<OccupantResponse>;
  createTenancy(payload: TenancyCreateRequest): Promise<TenancyWithOccupantsResponse>;
  endTenancy(tenancyId: string, payload: TenancyEndRequest): Promise<TenancyResponse>;
  getActiveRoomTenancy(roomId: string): Promise<TenancyWithOccupantsResponse | null>;
  listTenancies(activeOnly?: boolean): Promise<TenancyWithOccupantsResponse[]>;
  updateOccupant(
    tenancyId: string,
    personId: string,
    payload: OccupantUpdateRequest,
  ): Promise<OccupantResponse>;
  updateTenancy(
    tenancyId: string,
    payload: TenancyUpdateRequest,
  ): Promise<TenancyResponse>;
};

export function createTenancyService(apiClient: ApiClient): TenancyService {
  function listTenancies(activeOnly = true): Promise<TenancyWithOccupantsResponse[]> {
    const params = new URLSearchParams({ active_only: String(activeOnly) });
    return apiClient.get<TenancyWithOccupantsResponse[]>(
      `${API_ENDPOINTS.tenancies.base}?${params.toString()}`,
    );
  }

  function createTenancy(
    payload: TenancyCreateRequest,
  ): Promise<TenancyWithOccupantsResponse> {
    return apiClient.postJson<TenancyCreateRequest, TenancyWithOccupantsResponse>(
      API_ENDPOINTS.tenancies.base,
      payload,
    );
  }

  function getActiveRoomTenancy(roomId: string): Promise<TenancyWithOccupantsResponse | null> {
    return apiClient.get<TenancyWithOccupantsResponse | null>(
      API_ENDPOINTS.rooms.activeTenancy(roomId),
    );
  }

  function addOccupant(
    tenancyId: string,
    payload: OccupantCreateRequest,
  ): Promise<OccupantResponse> {
    return apiClient.postJson<OccupantCreateRequest, OccupantResponse>(
      API_ENDPOINTS.tenancies.occupants(tenancyId),
      payload,
    );
  }

  function updateOccupant(
    tenancyId: string,
    personId: string,
    payload: OccupantUpdateRequest,
  ): Promise<OccupantResponse> {
    return apiClient.patchJson<OccupantUpdateRequest, OccupantResponse>(
      API_ENDPOINTS.tenancies.occupant(tenancyId, personId),
      payload,
    );
  }

  function updateTenancy(
    tenancyId: string,
    payload: TenancyUpdateRequest,
  ): Promise<TenancyResponse> {
    return apiClient.patchJson<TenancyUpdateRequest, TenancyResponse>(
      API_ENDPOINTS.tenancies.detail(tenancyId),
      payload,
    );
  }

  function endTenancy(tenancyId: string, payload: TenancyEndRequest): Promise<TenancyResponse> {
    return apiClient.postJson<TenancyEndRequest, TenancyResponse>(
      API_ENDPOINTS.tenancies.end(tenancyId),
      payload,
    );
  }

  return {
    addOccupant,
    createTenancy,
    endTenancy,
    getActiveRoomTenancy,
    listTenancies,
    updateOccupant,
    updateTenancy,
  };
}
