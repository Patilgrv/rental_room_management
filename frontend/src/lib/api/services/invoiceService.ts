import type { ApiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  InvoiceCreateRequest,
  InvoiceListFilters,
  InvoicePreviewRequest,
  InvoicePreviewResponse,
  InvoiceResponse,
} from "@/types/api/invoice";

export type InvoiceService = {
  getInvoice(invoiceId: string): Promise<InvoiceResponse>;
  issueInvoice(payload: InvoiceCreateRequest): Promise<InvoiceResponse>;
  listInvoices(filters?: InvoiceListFilters): Promise<InvoiceResponse[]>;
  previewInvoice(payload: InvoicePreviewRequest): Promise<InvoicePreviewResponse>;
};

export function createInvoiceService(apiClient: ApiClient): InvoiceService {
  function listInvoices(filters: InvoiceListFilters = {}): Promise<InvoiceResponse[]> {
    const params = new URLSearchParams();

    if (filters.room_id) {
      params.set("room_id", filters.room_id);
    }
    if (filters.billing_month) {
      params.set("billing_month", filters.billing_month);
    }
    if (filters.status) {
      params.set("status", filters.status);
    }

    const query = params.toString();
    return apiClient.get<InvoiceResponse[]>(
      query ? `${API_ENDPOINTS.invoices.base}?${query}` : API_ENDPOINTS.invoices.base,
    );
  }

  function getInvoice(invoiceId: string): Promise<InvoiceResponse> {
    return apiClient.get<InvoiceResponse>(`${API_ENDPOINTS.invoices.base}/${invoiceId}`);
  }

  function previewInvoice(payload: InvoicePreviewRequest): Promise<InvoicePreviewResponse> {
    return apiClient.postJson<InvoicePreviewRequest, InvoicePreviewResponse>(
      API_ENDPOINTS.invoices.preview,
      payload,
    );
  }

  function issueInvoice(payload: InvoiceCreateRequest): Promise<InvoiceResponse> {
    return apiClient.postJson<InvoiceCreateRequest, InvoiceResponse>(
      API_ENDPOINTS.invoices.base,
      payload,
    );
  }

  return {
    getInvoice,
    issueInvoice,
    listInvoices,
    previewInvoice,
  };
}
