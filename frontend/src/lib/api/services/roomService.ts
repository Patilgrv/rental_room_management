import type { ApiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  RoomBillingContextResponse,
  RoomCreateRequest,
  RoomResponse,
  RoomUpdateRequest,
} from "@/types/api/room";

export type RoomService = {
  createRoom(payload: RoomCreateRequest): Promise<RoomResponse>;
  getBillingContext(roomId: string): Promise<RoomBillingContextResponse>;
  listRooms(activeOnly?: boolean): Promise<RoomResponse[]>;
  updateRoom(roomId: string, payload: RoomUpdateRequest): Promise<RoomResponse>;
};

export function createRoomService(apiClient: ApiClient): RoomService {
  function listRooms(activeOnly = true): Promise<RoomResponse[]> {
    const params = new URLSearchParams({ active_only: String(activeOnly) });

    return apiClient.get<RoomResponse[]>(`${API_ENDPOINTS.rooms.base}?${params.toString()}`);
  }

  function createRoom(payload: RoomCreateRequest): Promise<RoomResponse> {
    return apiClient.postJson<RoomCreateRequest, RoomResponse>(API_ENDPOINTS.rooms.base, payload);
  }

  function getBillingContext(roomId: string): Promise<RoomBillingContextResponse> {
    return apiClient.get<RoomBillingContextResponse>(API_ENDPOINTS.rooms.billingContext(roomId));
  }

  function updateRoom(roomId: string, payload: RoomUpdateRequest): Promise<RoomResponse> {
    return apiClient.patchJson<RoomUpdateRequest, RoomResponse>(
      API_ENDPOINTS.rooms.detail(roomId),
      payload,
    );
  }

  return {
    createRoom,
    getBillingContext,
    listRooms,
    updateRoom,
  };
}
