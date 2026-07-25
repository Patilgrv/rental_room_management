import type { ApiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  PersonCreateRequest,
  PersonResponse,
  PersonUpdateRequest,
} from "@/types/api/person";

export type PersonService = {
  createPerson(payload: PersonCreateRequest): Promise<PersonResponse>;
  getPerson(personId: string): Promise<PersonResponse>;
  listPeople(activeOnly?: boolean): Promise<PersonResponse[]>;
  updatePerson(personId: string, payload: PersonUpdateRequest): Promise<PersonResponse>;
  uploadAadhaarCard(personId: string, file: File): Promise<PersonResponse>;
  uploadPhoto(personId: string, file: File): Promise<PersonResponse>;
};

export function createPersonService(apiClient: ApiClient): PersonService {
  function listPeople(activeOnly = true): Promise<PersonResponse[]> {
    const params = new URLSearchParams({ active_only: String(activeOnly) });
    return apiClient.get<PersonResponse[]>(`${API_ENDPOINTS.people.base}?${params.toString()}`);
  }

  function createPerson(payload: PersonCreateRequest): Promise<PersonResponse> {
    return apiClient.postJson<PersonCreateRequest, PersonResponse>(
      API_ENDPOINTS.people.base,
      payload,
    );
  }

  function getPerson(personId: string): Promise<PersonResponse> {
    return apiClient.get<PersonResponse>(API_ENDPOINTS.people.detail(personId));
  }

  function updatePerson(
    personId: string,
    payload: PersonUpdateRequest,
  ): Promise<PersonResponse> {
    return apiClient.patchJson<PersonUpdateRequest, PersonResponse>(
      API_ENDPOINTS.people.detail(personId),
      payload,
    );
  }

  function uploadPhoto(personId: string, file: File): Promise<PersonResponse> {
    const formData = new FormData();
    formData.append("file", file);

    return apiClient.postMultipart<PersonResponse>(API_ENDPOINTS.people.photo(personId), formData);
  }

  function uploadAadhaarCard(personId: string, file: File): Promise<PersonResponse> {
    const formData = new FormData();
    formData.append("file", file);

    return apiClient.postMultipart<PersonResponse>(
      API_ENDPOINTS.people.aadhaarCard(personId),
      formData,
    );
  }

  return {
    createPerson,
    getPerson,
    listPeople,
    updatePerson,
    uploadAadhaarCard,
    uploadPhoto,
  };
}
