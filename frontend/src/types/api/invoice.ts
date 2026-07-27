export type InvoicePreviewRequest = {
  tenancy_id: string;
  billing_month: string;
  meter_reading_id: string;
  other_charges?: string;
  credits?: string;
  notes?: string | null;
};

export type InvoicePreviewResponse = {
  room_id: string;
  tenancy_id: string;
  meter_reading_id: string;
  billing_month: string;
  can_issue: boolean;
  previous_reading: string;
  current_reading: string;
  units_consumed: string;
  electricity_rate: string;
  electricity_amount: string;
  rent_amount: string;
  previous_balance: string;
  other_charges: string;
  credits: string;
  total_amount: string;
  due_date: string;
  warnings: string[];
};

export type InvoiceCreateRequest = InvoicePreviewRequest;

export type InvoiceStatus = "issued" | "paid" | "cancelled";

export type InvoiceResponse = Omit<InvoicePreviewResponse, "can_issue" | "warnings"> & {
  id: string;
  invoice_number: string;
  status: InvoiceStatus;
  notes: string | null;
  issued_at: string;
  created_at: string;
  updated_at: string;
};

export type InvoiceListFilters = {
  room_id?: string;
  billing_month?: string;
  status?: InvoiceStatus;
};
