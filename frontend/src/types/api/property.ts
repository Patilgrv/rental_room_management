export type PropertyCreateRequest = {
  name: string;
  address: string;
  timezone?: string;
};

export type PropertyResponse = {
  id: string;
  name: string;
  address: string;
  timezone: string;
  active: boolean;
  created_at: string;
  updated_at: string;
};
