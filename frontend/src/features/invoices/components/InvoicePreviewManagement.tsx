"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

import { useToast } from "@/components/feedback/AppFeedbackProvider";
import { getApiErrorMessage } from "@/lib/api/errors";
import {
  invoiceService,
  meterReadingService,
  roomService,
  tenancyService,
} from "@/lib/api/services";
import type {
  InvoiceListFilters,
  InvoicePreviewResponse,
  InvoiceResponse,
  InvoiceStatus,
} from "@/types/api/invoice";
import type { MeterReadingResponse } from "@/types/api/meterReading";
import type { RoomResponse } from "@/types/api/room";
import type { TenancyWithOccupantsResponse } from "@/types/api/tenancy";

type PreviewFormState = {
  room_id: string;
  billing_month: string;
  meter_reading_id: string;
  other_charges: string;
  credits: string;
  notes: string;
};

type InvoiceFilterState = {
  room_id: string;
  billing_month: string;
  status: "" | InvoiceStatus;
};

const currentMonth = new Date().toISOString().slice(0, 7);

const emptyForm: PreviewFormState = {
  room_id: "",
  billing_month: currentMonth,
  meter_reading_id: "",
  other_charges: "0.00",
  credits: "0.00",
  notes: "",
};

const emptyFilters: InvoiceFilterState = {
  room_id: "",
  billing_month: "",
  status: "",
};

export function InvoicePreviewManagement() {
  const toast = useToast();
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [tenancies, setTenancies] = useState<TenancyWithOccupantsResponse[]>([]);
  const [readings, setReadings] = useState<MeterReadingResponse[]>([]);
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [invoiceFilters, setInvoiceFilters] = useState<InvoiceFilterState>(emptyFilters);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceResponse | null>(null);
  const [form, setForm] = useState<PreviewFormState>(emptyForm);
  const [preview, setPreview] = useState<InvoicePreviewResponse | null>(null);
  const [issuedInvoice, setIssuedInvoice] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [saving, setSaving] = useState(false);
  const [issuing, setIssuing] = useState(false);

  const activeRooms = rooms.filter((room) => room.active);
  const activeTenancyByRoomId = useMemo(
    () =>
      new Map(
        tenancies
          .filter((tenancy) => tenancy.status === "active")
          .map((tenancy) => [tenancy.room_id, tenancy]),
      ),
    [tenancies],
  );
  const selectedRoom = rooms.find((room) => room.id === form.room_id) ?? null;
  const selectedTenancy = activeTenancyByRoomId.get(form.room_id) ?? null;
  const confirmedReadings = readings.filter(
    (reading) => reading.status === "confirmed" && reading.confirmed_reading !== null,
  );
  const selectedReading =
    confirmedReadings.find((reading) => reading.id === form.meter_reading_id) ?? null;

  useEffect(() => {
    void loadPageData();
  }, []);

  async function loadPageData() {
    setLoading(true);

    try {
      const [roomList, tenancyList, invoiceList] = await Promise.all([
        roomService.listRooms(false),
        tenancyService.listTenancies(true),
        invoiceService.listInvoices(),
      ]);
      const firstRoom = roomList.find((room) => room.active);
      setRooms(roomList);
      setTenancies(tenancyList);
      setInvoices(invoiceList);

      if (firstRoom) {
        setForm((current) => ({ ...current, room_id: current.room_id || firstRoom.id }));
        await loadReadings(firstRoom.id);
      }
    } catch (error) {
      toast.error("Unable to load invoice data", getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function loadInvoices(filters: InvoiceFilterState = invoiceFilters) {
    setLoadingInvoices(true);

    try {
      const listFilters: InvoiceListFilters = {};
      if (filters.room_id) {
        listFilters.room_id = filters.room_id;
      }
      if (filters.billing_month) {
        listFilters.billing_month = `${filters.billing_month}-01`;
      }
      if (filters.status) {
        listFilters.status = filters.status;
      }

      const invoiceList = await invoiceService.listInvoices(listFilters);
      setInvoices(invoiceList);
    } catch (error) {
      toast.error("Unable to load invoices", getApiErrorMessage(error));
    } finally {
      setLoadingInvoices(false);
    }
  }

  async function loadReadings(roomId: string) {
    const roomReadings = await meterReadingService.listRoomReadings(roomId);
    const sorted = [...roomReadings].sort((first, second) =>
      second.reading_date.localeCompare(first.reading_date),
    );
    setReadings(sorted);
    const firstConfirmed = sorted.find(
      (reading) => reading.status === "confirmed" && reading.confirmed_reading !== null,
    );
    setForm((current) => ({
      ...current,
      meter_reading_id:
        current.room_id === roomId && current.meter_reading_id
          ? current.meter_reading_id
          : firstConfirmed?.id ?? "",
    }));
  }

  function updateField(field: keyof PreviewFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setPreview(null);
    setIssuedInvoice(null);
  }

  async function handleRoomChange(roomId: string) {
    setPreview(null);
    setIssuedInvoice(null);
    setForm((current) => ({ ...current, room_id: roomId, meter_reading_id: "" }));

    if (roomId) {
      await loadReadings(roomId);
    } else {
      setReadings([]);
    }
  }

  async function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedTenancy) {
      toast.warning("No active tenancy", "Select a room with an active tenancy first.");
      return;
    }

    setSaving(true);

    try {
      const result = await invoiceService.previewInvoice({
        tenancy_id: selectedTenancy.id,
        billing_month: `${form.billing_month}-01`,
        meter_reading_id: form.meter_reading_id,
        other_charges: form.other_charges || "0.00",
        credits: form.credits || "0.00",
        notes: form.notes.trim() || null,
      });
      setPreview(result);
      setIssuedInvoice(null);
      toast.success("Invoice preview ready", "Review the amount before issuing.");
    } catch (error) {
      toast.error("Unable to preview invoice", getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleIssueInvoice() {
    if (!selectedTenancy || !preview) {
      return;
    }

    setIssuing(true);

    try {
      const invoice = await invoiceService.issueInvoice({
        tenancy_id: selectedTenancy.id,
        billing_month: `${form.billing_month}-01`,
        meter_reading_id: form.meter_reading_id,
        other_charges: form.other_charges || "0.00",
        credits: form.credits || "0.00",
        notes: form.notes.trim() || null,
      });
      setIssuedInvoice(invoice);
      setSelectedInvoice(invoice);
      await loadInvoices();
      toast.success("Invoice issued", `Invoice ${invoice.invoice_number} is now saved.`);
    } catch (error) {
      toast.error("Unable to issue invoice", getApiErrorMessage(error));
    } finally {
      setIssuing(false);
    }
  }

  function updateInvoiceFilter(field: keyof InvoiceFilterState, value: string) {
    setInvoiceFilters((current) => ({ ...current, [field]: value }));
  }

  async function handleApplyInvoiceFilters() {
    setSelectedInvoice(null);
    await loadInvoices(invoiceFilters);
  }

  async function handleClearInvoiceFilters() {
    setInvoiceFilters(emptyFilters);
    setSelectedInvoice(null);
    await loadInvoices(emptyFilters);
  }

  async function handleViewInvoice(invoiceId: string) {
    try {
      const invoice = await invoiceService.getInvoice(invoiceId);
      setSelectedInvoice(invoice);
    } catch (error) {
      toast.error("Unable to load invoice", getApiErrorMessage(error));
    }
  }

  function handleDownloadInvoice(invoice: InvoiceResponse) {
    downloadInvoice(invoice, rooms);
    toast.success("Invoice download started", invoice.invoice_number);
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Invoices</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950">Invoices</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Review generated invoices, then create new invoices from confirmed meter readings.
        </p>
      </header>

      <section className="rounded border border-stone-300 bg-white shadow-sm">
        <div className="border-b border-stone-300 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-950">Generated invoices</h2>
        </div>

        <div className="grid gap-4 px-5 py-5 md:grid-cols-[1fr_1fr_1fr_auto_auto]">
          <Field label="Room">
            <select
              value={invoiceFilters.room_id}
              onChange={(event) => updateInvoiceFilter("room_id", event.target.value)}
              className={inputClass}
            >
              <option value="">All rooms</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.room_number}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Billing month">
            <input
              value={invoiceFilters.billing_month}
              type="month"
              onChange={(event) => updateInvoiceFilter("billing_month", event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Status">
            <select
              value={invoiceFilters.status}
              onChange={(event) => updateInvoiceFilter("status", event.target.value)}
              className={inputClass}
            >
              <option value="">All statuses</option>
              <option value="issued">Issued</option>
              <option value="paid">Paid</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </Field>

          <button
            type="button"
            onClick={() => void handleApplyInvoiceFilters()}
            className="self-end rounded bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Apply
          </button>

          <button
            type="button"
            onClick={() => void handleClearInvoiceFilters()}
            className="self-end rounded border border-stone-300 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-stone-50"
          >
            Clear
          </button>
        </div>

        <InvoiceTable
          invoices={invoices}
          loading={loadingInvoices}
          rooms={rooms}
          selectedInvoiceId={selectedInvoice?.id ?? null}
          onDownload={handleDownloadInvoice}
          onView={(invoiceId) => void handleViewInvoice(invoiceId)}
        />

        {selectedInvoice ? (
          <div className="border-t border-stone-300 px-5 py-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-base font-semibold text-slate-950">
                Invoice {selectedInvoice.invoice_number}
              </h3>
              <button
                type="button"
                onClick={() => handleDownloadInvoice(selectedInvoice)}
                className="rounded bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Download invoice
              </button>
            </div>
            <InvoiceSnapshot invoice={selectedInvoice} rooms={rooms} />
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
        <section className="rounded border border-stone-300 bg-white shadow-sm">
          <div className="border-b border-stone-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-950">Preview inputs</h2>
          </div>

          <form className="space-y-4 px-5 py-5" onSubmit={handlePreview}>
            <Field label="Room">
              <select
                value={form.room_id}
                required
                onChange={(event) => void handleRoomChange(event.target.value)}
                className={inputClass}
              >
                <option value="">Select room</option>
                {activeRooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.room_number}
                  </option>
                ))}
              </select>
            </Field>

            <div className="rounded border border-stone-300 bg-stone-50 p-4 text-sm text-slate-700">
              <p className="font-medium text-slate-950">
                Active tenant: {primaryTenantName(selectedTenancy)}
              </p>
              <p className="mt-2">Room rent default: Rs {selectedRoom?.default_rent ?? "-"}</p>
              <p className="mt-1">
                Tenancy rent: Rs {selectedTenancy?.agreed_rent ?? "-"}
              </p>
            </div>

            <Field label="Billing month">
              <input
                value={form.billing_month}
                required
                type="month"
                onChange={(event) => updateField("billing_month", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Confirmed meter reading">
              <select
                value={form.meter_reading_id}
                required
                onChange={(event) => updateField("meter_reading_id", event.target.value)}
                className={inputClass}
              >
                <option value="">Select reading</option>
                {confirmedReadings.map((reading) => (
                  <option key={reading.id} value={reading.id}>
                    {reading.reading_date} - {reading.confirmed_reading}
                  </option>
                ))}
              </select>
            </Field>

            {selectedReading ? (
              <div className="rounded border border-teal-100 bg-teal-50 p-4 text-sm text-teal-900">
                <p>Previous: {selectedReading.previous_reading}</p>
                <p className="mt-1">Current: {selectedReading.confirmed_reading}</p>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Other charges">
                <input
                  value={form.other_charges}
                  required
                  inputMode="decimal"
                  onChange={(event) => updateField("other_charges", event.target.value)}
                  className={inputClass}
                />
              </Field>

              <Field label="Credits">
                <input
                  value={form.credits}
                  required
                  inputMode="decimal"
                  onChange={(event) => updateField("credits", event.target.value)}
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="Notes">
              <textarea
                value={form.notes}
                rows={3}
                onChange={(event) => updateField("notes", event.target.value)}
                className="w-full rounded border border-stone-300 px-3 py-2 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
              />
            </Field>

            <button
              type="submit"
              disabled={loading || saving || !selectedTenancy || confirmedReadings.length === 0}
              className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {saving ? "Previewing..." : "Preview invoice"}
            </button>
          </form>
        </section>

        <section className="rounded border border-stone-300 bg-white shadow-sm">
          <div className="border-b border-stone-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-950">Invoice breakdown</h2>
            <p className="mt-1 text-sm text-slate-600">
              Review the calculated snapshot before issuing the final invoice.
            </p>
          </div>

          {preview ? (
            <>
              <InvoiceBreakdown preview={preview} room={selectedRoom} tenancy={selectedTenancy} />
              <IssuePanel
                invoice={issuedInvoice}
                issuing={issuing}
                onIssue={() => void handleIssueInvoice()}
              />
            </>
          ) : (
            <div className="px-5 py-12 text-center text-sm text-slate-600">
              Select inputs and click Preview invoice.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 disabled:bg-stone-100";

function InvoiceBreakdown({
  preview,
  room,
  tenancy,
}: Readonly<{
  preview: InvoicePreviewResponse;
  room: RoomResponse | null;
  tenancy: TenancyWithOccupantsResponse | null;
}>) {
  return (
    <div className="px-5 py-5">
      <div className="grid gap-4 rounded border border-stone-300 bg-stone-50 p-4 text-sm sm:grid-cols-3">
        <Detail label="Room" value={room?.room_number ?? preview.room_id} />
        <Detail label="Tenant" value={primaryTenantName(tenancy)} />
        <Detail label="Due date" value={preview.due_date} />
      </div>

      <div className="mt-5 overflow-hidden rounded border border-stone-300">
        <LineItem label="Rent" value={`Rs ${preview.rent_amount}`} />
        <LineItem label="Units consumed" value={preview.units_consumed} />
        <LineItem label="Electricity rate" value={`Rs ${preview.electricity_rate} / unit`} />
        <LineItem label="Electricity amount" value={`Rs ${preview.electricity_amount}`} />
        <LineItem label="Previous balance" value={`Rs ${preview.previous_balance}`} />
        <LineItem label="Other charges" value={`Rs ${preview.other_charges}`} />
        <LineItem label="Credits" value={`Rs ${preview.credits}`} />
        <div className="flex items-center justify-between bg-teal-700 px-4 py-4 text-white">
          <span className="text-sm font-semibold">Total amount</span>
          <span className="text-xl font-semibold">Rs {preview.total_amount}</span>
        </div>
      </div>

      {preview.warnings.length > 0 ? (
        <div className="mt-4 rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {preview.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function IssuePanel({
  invoice,
  issuing,
  onIssue,
}: Readonly<{
  invoice: InvoiceResponse | null;
  issuing: boolean;
  onIssue: () => void;
}>) {
  return (
    <div className="border-t border-stone-300 px-5 py-4">
      {invoice ? (
        <div className="rounded border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
          <p className="font-semibold">Invoice issued</p>
          <p className="mt-1">Invoice number: {invoice.invoice_number}</p>
          <p className="mt-1">Status: {invoice.status}</p>
        </div>
      ) : null}

      <button
        type="button"
        disabled={issuing || invoice !== null}
        onClick={onIssue}
        className="mt-4 h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {issuing ? "Issuing..." : invoice ? "Invoice issued" : "Issue final invoice"}
      </button>
    </div>
  );
}

function InvoiceTable({
  invoices,
  loading,
  rooms,
  selectedInvoiceId,
  onDownload,
  onView,
}: Readonly<{
  invoices: InvoiceResponse[];
  loading: boolean;
  rooms: RoomResponse[];
  selectedInvoiceId: string | null;
  onDownload: (invoice: InvoiceResponse) => void;
  onView: (invoiceId: string) => void;
}>) {
  return (
    <div className="overflow-x-auto border-t border-stone-300">
      <table className="min-w-full divide-y divide-stone-300 text-sm">
        <thead className="bg-stone-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-5 py-3">Invoice</th>
            <th className="px-5 py-3">Room</th>
            <th className="px-5 py-3">Billing month</th>
            <th className="px-5 py-3">Due date</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3 text-right">Amount</th>
            <th className="px-5 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-200 bg-white">
          {loading ? (
            <tr>
              <td colSpan={7} className="px-5 py-8 text-center text-slate-600">
                Loading invoices...
              </td>
            </tr>
          ) : null}

          {!loading && invoices.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-5 py-8 text-center text-slate-600">
                No invoices generated yet.
              </td>
            </tr>
          ) : null}

          {!loading
            ? invoices.map((invoice) => (
                <tr
                  key={invoice.id}
                  className={invoice.id === selectedInvoiceId ? "bg-teal-50" : undefined}
                >
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-950">
                    {invoice.invoice_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                    {roomLabel(rooms, invoice.room_id)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                    {formatMonth(invoice.billing_month)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                    {invoice.due_date}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <StatusBadge status={invoice.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-slate-950">
                    Rs {invoice.total_amount}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onView(invoice.id)}
                        className="rounded border border-stone-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-stone-50"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownload(invoice)}
                        className="rounded bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                      >
                        Download
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            : null}
        </tbody>
      </table>
    </div>
  );
}

function InvoiceSnapshot({
  invoice,
  rooms,
}: Readonly<{ invoice: InvoiceResponse; rooms: RoomResponse[] }>) {
  return (
    <div className="mt-4">
      <div className="grid gap-4 rounded border border-stone-300 bg-stone-50 p-4 text-sm sm:grid-cols-4">
        <Detail label="Room" value={roomLabel(rooms, invoice.room_id)} />
        <Detail label="Billing month" value={formatMonth(invoice.billing_month)} />
        <Detail label="Issued at" value={formatDateTime(invoice.issued_at)} />
        <Detail label="Status" value={invoice.status} />
      </div>

      <div className="mt-4 overflow-hidden rounded border border-stone-300">
        <LineItem label="Previous reading" value={invoice.previous_reading} />
        <LineItem label="Current reading" value={invoice.current_reading} />
        <LineItem label="Units consumed" value={invoice.units_consumed} />
        <LineItem label="Rent" value={`Rs ${invoice.rent_amount}`} />
        <LineItem label="Electricity rate" value={`Rs ${invoice.electricity_rate} / unit`} />
        <LineItem label="Electricity amount" value={`Rs ${invoice.electricity_amount}`} />
        <LineItem label="Previous balance" value={`Rs ${invoice.previous_balance}`} />
        <LineItem label="Other charges" value={`Rs ${invoice.other_charges}`} />
        <LineItem label="Credits" value={`Rs ${invoice.credits}`} />
        <div className="flex items-center justify-between bg-teal-700 px-4 py-4 text-white">
          <span className="text-sm font-semibold">Total amount</span>
          <span className="text-xl font-semibold">Rs {invoice.total_amount}</span>
        </div>
      </div>

      {invoice.notes ? (
        <div className="mt-4 rounded border border-stone-300 px-4 py-3 text-sm text-slate-700">
          <p className="font-medium text-slate-950">Notes</p>
          <p className="mt-1">{invoice.notes}</p>
        </div>
      ) : null}
    </div>
  );
}

function StatusBadge({ status }: Readonly<{ status: InvoiceStatus }>) {
  const className =
    status === "paid"
      ? "bg-teal-50 text-teal-800"
      : status === "cancelled"
        ? "bg-rose-50 text-rose-800"
        : "bg-amber-50 text-amber-800";

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${className}`}>
      {status}
    </span>
  );
}

function Field({ children, label }: Readonly<{ children: ReactNode; label: string }>) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

function Detail({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-medium text-slate-900">{value}</p>
    </div>
  );
}

function LineItem({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="flex items-center justify-between border-b border-stone-300 px-4 py-3 text-sm last:border-b-0">
      <span className="text-slate-600">{label}</span>
      <span className="font-medium text-slate-950">{value}</span>
    </div>
  );
}

function primaryTenantName(tenancy: TenancyWithOccupantsResponse | null): string {
  if (!tenancy) {
    return "No active tenancy";
  }

  const primary = tenancy.occupants.find((occupant) => occupant.role === "primary");
  return primary?.person?.full_name ?? "Primary tenant not assigned";
}

function roomLabel(rooms: RoomResponse[], roomId: string): string {
  return rooms.find((room) => room.id === roomId)?.room_number ?? roomId;
}

function formatMonth(value: string): string {
  return value.slice(0, 7);
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function downloadInvoice(invoice: InvoiceResponse, rooms: RoomResponse[]): void {
  const html = buildInvoiceHtml(invoice, rooms);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${invoice.invoice_number}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function buildInvoiceHtml(invoice: InvoiceResponse, rooms: RoomResponse[]): string {
  const room = roomLabel(rooms, invoice.room_id);
  const rows = [
    ["Previous reading", invoice.previous_reading],
    ["Current reading", invoice.current_reading],
    ["Units consumed", invoice.units_consumed],
    ["Rent", `Rs ${invoice.rent_amount}`],
    ["Electricity rate", `Rs ${invoice.electricity_rate} / unit`],
    ["Electricity amount", `Rs ${invoice.electricity_amount}`],
    ["Previous balance", `Rs ${invoice.previous_balance}`],
    ["Other charges", `Rs ${invoice.other_charges}`],
    ["Credits", `Rs ${invoice.credits}`],
  ];

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(invoice.invoice_number)}</title>
    <style>
      body { color: #0f172a; font-family: Arial, sans-serif; margin: 32px; }
      header { border-bottom: 2px solid #0f766e; margin-bottom: 24px; padding-bottom: 16px; }
      h1 { font-size: 24px; margin: 0 0 8px; }
      .meta { display: grid; gap: 12px; grid-template-columns: repeat(4, 1fr); margin-bottom: 24px; }
      .box { background: #f8fafc; border: 1px solid #d6d3d1; padding: 12px; }
      .label { color: #64748b; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
      .value { font-size: 14px; font-weight: 700; margin-top: 6px; }
      table { border-collapse: collapse; margin-top: 16px; width: 100%; }
      td { border-bottom: 1px solid #d6d3d1; padding: 12px; }
      td:last-child { font-weight: 700; text-align: right; }
      .total { background: #0f766e; color: #fff; font-size: 18px; }
      .notes { border: 1px solid #d6d3d1; margin-top: 20px; padding: 12px; }
      @media print { body { margin: 16px; } }
    </style>
  </head>
  <body>
    <header>
      <h1>Invoice ${escapeHtml(invoice.invoice_number)}</h1>
      <div>Status: ${escapeHtml(invoice.status)}</div>
    </header>
    <section class="meta">
      <div class="box"><div class="label">Room</div><div class="value">${escapeHtml(room)}</div></div>
      <div class="box"><div class="label">Billing month</div><div class="value">${escapeHtml(formatMonth(invoice.billing_month))}</div></div>
      <div class="box"><div class="label">Due date</div><div class="value">${escapeHtml(invoice.due_date)}</div></div>
      <div class="box"><div class="label">Issued at</div><div class="value">${escapeHtml(formatDateTime(invoice.issued_at))}</div></div>
    </section>
    <table>
      <tbody>
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`,
          )
          .join("")}
        <tr class="total"><td>Total amount</td><td>Rs ${escapeHtml(invoice.total_amount)}</td></tr>
      </tbody>
    </table>
    ${
      invoice.notes
        ? `<section class="notes"><div class="label">Notes</div><p>${escapeHtml(invoice.notes)}</p></section>`
        : ""
    }
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
