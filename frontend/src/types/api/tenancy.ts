import type { PersonResponse } from "@/types/api/person";

export type TenancyCreateRequest = {
  room_id: string;
  start_date: string;
  agreed_rent: string;
  electricity_rate_override?: string | null;
  deposit?: string;
  expected_occupants?: number;
  primary_person_id?: string | null;
};

export type TenancyUpdateRequest = Partial<{
  agreed_rent: string;
  electricity_rate_override: string | null;
  deposit: string;
  expected_occupants: number;
}>;

export type TenancyEndRequest = {
  end_date: string;
};

export type OccupantCreateRequest = {
  person_id: string;
  role?: "primary" | "occupant";
  relationship?: string | null;
  joined_date: string;
  rent_responsible?: boolean;
};

export type OccupantUpdateRequest = Partial<{
  role: "primary" | "occupant";
  relationship: string | null;
  left_date: string | null;
  rent_responsible: boolean;
}>;

export type OccupantResponse = {
  tenancy_id: string;
  person_id: string;
  person: PersonResponse | null;
  role: "primary" | "occupant";
  relationship: string | null;
  joined_date: string;
  left_date: string | null;
  rent_responsible: boolean;
};

export type TenancyResponse = {
  id: string;
  room_id: string;
  start_date: string;
  end_date: string | null;
  agreed_rent: string;
  electricity_rate_override: string | null;
  deposit: string;
  expected_occupants: number;
  status: "active" | "ended";
  created_at: string;
  updated_at: string;
};

export type TenancyWithOccupantsResponse = TenancyResponse & {
  occupants: OccupantResponse[];
};
