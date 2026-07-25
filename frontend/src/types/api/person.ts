export type PersonCreateRequest = {
  full_name: string;
  phone?: string | null;
  email?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  aadhaar_number?: string | null;
  photo_url?: string | null;
  aadhaar_card_image_url?: string | null;
};

export type PersonUpdateRequest = Partial<PersonCreateRequest> & {
  active?: boolean;
};

export type PersonResponse = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  aadhaar_number: string | null;
  photo_url: string | null;
  aadhaar_card_image_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};
