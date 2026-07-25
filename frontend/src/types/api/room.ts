export type RoomCreateRequest = {
  property_id: string;
  room_number: string;
  default_rent: string;
  electricity_rate: string;
  billing_day: number;
  due_day: number;
};

export type RoomUpdateRequest = Partial<{
  room_number: string;
  default_rent: string;
  electricity_rate: string;
  billing_day: number;
  due_day: number;
  active: boolean;
}>;

export type RoomResponse = {
  id: string;
  property_id: string;
  room_number: string;
  default_rent: string;
  electricity_rate: string;
  billing_day: number;
  due_day: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type RoomBillingContextResponse = {
  room: RoomResponse;
  effective_rent: string;
  effective_electricity_rate: string;
  billing_day: number;
  due_day: number;
};
