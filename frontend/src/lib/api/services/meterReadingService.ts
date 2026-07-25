import type { ApiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  ImageMeterReadingCreateRequest,
  ManualMeterReadingCreateRequest,
  MeterReadingResponse,
} from "@/types/api/meterReading";

export type MeterReadingService = {
  createImageReading(payload: ImageMeterReadingCreateRequest): Promise<MeterReadingResponse>;
  createManualReading(payload: ManualMeterReadingCreateRequest): Promise<MeterReadingResponse>;
  listRoomReadings(roomId: string): Promise<MeterReadingResponse[]>;
};

export function createMeterReadingService(apiClient: ApiClient): MeterReadingService {
  function createManualReading(
    payload: ManualMeterReadingCreateRequest,
  ): Promise<MeterReadingResponse> {
    return apiClient.postJson<ManualMeterReadingCreateRequest, MeterReadingResponse>(
      API_ENDPOINTS.meterReadings.manual,
      payload,
    );
  }

  function createImageReading(
    payload: ImageMeterReadingCreateRequest,
  ): Promise<MeterReadingResponse> {
    const formData = new FormData();
    formData.append("room_id", payload.room_id);
    formData.append("tenancy_id", payload.tenancy_id);
    formData.append("reading_date", payload.reading_date);
    formData.append("file", payload.file);

    return apiClient.postMultipart<MeterReadingResponse>(
      API_ENDPOINTS.meterReadings.image,
      formData,
    );
  }

  function listRoomReadings(roomId: string): Promise<MeterReadingResponse[]> {
    return apiClient.get<MeterReadingResponse[]>(API_ENDPOINTS.meterReadings.byRoom(roomId));
  }

  return {
    createImageReading,
    createManualReading,
    listRoomReadings,
  };
}
