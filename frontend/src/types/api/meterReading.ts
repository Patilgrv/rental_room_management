export type ManualMeterReadingCreateRequest = {
  room_id: string;
  tenancy_id: string;
  reading_date: string;
  confirmed_reading: string;
};

export type ImageMeterReadingCreateRequest = {
  room_id: string;
  tenancy_id: string;
  reading_date: string;
  file: File;
};

export type MeterReadingResponse = {
  id: string;
  room_id: string;
  tenancy_id: string;
  reading_date: string;
  previous_reading: string;
  ocr_reading: string | null;
  confirmed_reading: string | null;
  image_key: string | null;
  confidence: string | null;
  status: "draft" | "confirmed" | "rejected";
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
};
