import type { ApiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  PersonCreateRequest,
  PersonResponse,
  PersonUpdateRequest,
} from "@/types/api/person";

export type PersonService = {
  createPerson(payload: PersonCreateRequest): Promise<PersonResponse>;
  listPeople(activeOnly?: boolean): Promise<PersonResponse[]>;
  updatePerson(personId: string, payload: PersonUpdateRequest): Promise<PersonResponse>;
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

  function updatePerson(
    personId: string,
    payload: PersonUpdateRequest,
  ): Promise<PersonResponse> {
    return apiClient.patchJson<PersonUpdateRequest, PersonResponse>(
      API_ENDPOINTS.people.detail(personId),
      payload,
    );
  }

  return {
    createPerson,
    listPeople,
    updatePerson,
  };
}
