"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

import { useToast } from "@/components/feedback/AppFeedbackProvider";
import { getApiErrorMessage } from "@/lib/api/errors";
import { meterReadingService, roomService, tenancyService } from "@/lib/api/services";
import type { MeterReadingResponse } from "@/types/api/meterReading";
import type { RoomResponse } from "@/types/api/room";
import type { TenancyWithOccupantsResponse } from "@/types/api/tenancy";

type EntryMode = "manual" | "image";

type ReadingFormState = {
  room_id: string;
  reading_date: string;
  confirmed_reading: string;
};

const today = new Date().toISOString().slice(0, 10);

const emptyForm: ReadingFormState = {
  room_id: "",
  reading_date: today,
  confirmed_reading: "",
};

export function MeterReadingManagement() {
  const toast = useToast();
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [tenancies, setTenancies] = useState<TenancyWithOccupantsResponse[]>([]);
  const [readings, setReadings] = useState<MeterReadingResponse[]>([]);
  const [form, setForm] = useState<ReadingFormState>(emptyForm);
  const [mode, setMode] = useState<EntryMode>("manual");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
  const previousReading = readings[0]?.confirmed_reading ?? "0.000";
  const unitsConsumed = calculateUnits(previousReading, form.confirmed_reading);
  const electricityAmount =
    selectedRoom && unitsConsumed !== null
      ? unitsConsumed * Number(selectedRoom.electricity_rate)
      : null;

  useEffect(() => {
    void loadPageData();
  }, []);

  async function loadPageData() {
    setLoading(true);

    try {
      const [roomList, tenancyList] = await Promise.all([
        roomService.listRooms(false),
        tenancyService.listTenancies(true),
      ]);
      const firstActiveRoom = roomList.find((room) => room.active);
      setRooms(roomList);
      setTenancies(tenancyList);
      setForm((current) => ({
        ...current,
        room_id: current.room_id || firstActiveRoom?.id || "",
      }));

      if (firstActiveRoom) {
        await loadRoomReadings(firstActiveRoom.id);
      }
    } catch (error) {
      toast.error("Unable to load meter reading data", getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function loadRoomReadings(roomId: string) {
    const roomReadings = await meterReadingService.listRoomReadings(roomId);
    setReadings(
      [...roomReadings].sort((first, second) =>
        second.reading_date.localeCompare(first.reading_date),
      ),
    );
  }

  function updateField(field: keyof ReadingFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleRoomChange(roomId: string) {
    updateField("room_id", roomId);
    setForm((current) => ({ ...current, room_id: roomId, confirmed_reading: "" }));
    if (roomId) {
      await loadRoomReadings(roomId);
    } else {
      setReadings([]);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedTenancy) {
      toast.warning("No active tenancy", "Select a room with an active tenancy first.");
      return;
    }

    setSaving(true);

    try {
      if (mode === "manual") {
        await meterReadingService.createManualReading({
          room_id: form.room_id,
          tenancy_id: selectedTenancy.id,
          reading_date: form.reading_date,
          confirmed_reading: form.confirmed_reading,
        });
        toast.success("Reading confirmed", "Manual meter reading has been saved.");
      }

      if (mode === "image") {
        if (!imageFile) {
          toast.warning("Image required", "Select a meter image before uploading.");
          return;
        }

        const reading = await meterReadingService.createImageReading({
          room_id: form.room_id,
          tenancy_id: selectedTenancy.id,
          reading_date: form.reading_date,
          file: imageFile,
        });
        toast.success(
          "Image uploaded",
          reading.ocr_reading
            ? `OCR extracted ${reading.ocr_reading}. Verify before billing.`
            : "OCR could not extract a number. Review the image manually.",
        );
      }

      await loadRoomReadings(form.room_id);
      setForm((current) => ({ ...current, confirmed_reading: "" }));
      setImageFile(null);
    } catch (error) {
      toast.error("Unable to save meter reading", getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
          Meter readings
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950">
          Room based meter readings
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Enter readings manually or upload a meter photo for OCR extraction. Readings are linked to
          the selected room and its active tenancy.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <section className="rounded border border-stone-300 bg-white shadow-sm">
          <div className="border-b border-stone-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-950">Add reading</h2>
          </div>

          <form className="space-y-4 px-5 py-5" onSubmit={handleSubmit}>
            <label className="block">
              <span className="text-sm font-medium text-slate-800">Input mode</span>
              <div className="mt-2 grid grid-cols-2 rounded border border-stone-300 p-1">
                <ModeButton active={mode === "manual"} label="Manual" onClick={() => setMode("manual")} />
                <ModeButton active={mode === "image"} label="Image OCR" onClick={() => setMode("image")} />
              </div>
            </label>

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

            <Field label="Reading date">
              <input
                value={form.reading_date}
                required
                type="date"
                onChange={(event) => updateField("reading_date", event.target.value)}
                className={inputClass}
              />
            </Field>

            <div className="rounded border border-stone-300 bg-stone-50 p-4 text-sm">
              <p className="font-medium text-slate-950">
                Active tenant: {primaryTenantName(selectedTenancy)}
              </p>
              <p className="mt-2 text-slate-600">Previous reading: {previousReading}</p>
              <p className="mt-1 text-slate-600">
                Rate: Rs {selectedRoom?.electricity_rate ?? "-"} / unit
              </p>
            </div>

            {mode === "manual" ? (
              <Field label="Current reading">
                <input
                  value={form.confirmed_reading}
                  required
                  inputMode="decimal"
                  onChange={(event) => updateField("confirmed_reading", event.target.value)}
                  className={inputClass}
                />
              </Field>
            ) : (
              <FileField selectedFile={imageFile} onChange={setImageFile} />
            )}

            {mode === "manual" ? (
              <div className="rounded border border-teal-100 bg-teal-50 p-4 text-sm text-teal-900">
                <p>Units: {unitsConsumed?.toFixed(3) ?? "-"}</p>
                <p className="mt-1">
                  Estimated electricity amount:{" "}
                  {electricityAmount !== null ? `Rs ${electricityAmount.toFixed(2)}` : "-"}
                </p>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading || saving || !selectedTenancy}
              className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {saving ? "Saving..." : mode === "manual" ? "Save manual reading" : "Upload image"}
            </button>
          </form>
        </section>

        <section className="overflow-hidden rounded border border-stone-300 bg-white shadow-sm">
          <div className="border-b border-stone-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-950">Room reading history</h2>
            <p className="mt-1 text-sm text-slate-600">
              Draft rows come from image OCR and should be verified before billing.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Previous</th>
                  <th className="px-5 py-3 font-semibold">OCR</th>
                  <th className="px-5 py-3 font-semibold">Confirmed</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Image</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {readings.length === 0 ? (
                  <tr>
                    <td className="px-5 py-6 text-slate-600" colSpan={6}>
                      No readings for this room yet.
                    </td>
                  </tr>
                ) : null}

                {readings.map((reading) => (
                  <tr key={reading.id} className="hover:bg-stone-50">
                    <td className="px-5 py-4 text-slate-700">{reading.reading_date}</td>
                    <td className="px-5 py-4 text-slate-700">{reading.previous_reading}</td>
                    <td className="px-5 py-4 text-slate-700">{reading.ocr_reading ?? "-"}</td>
                    <td className="px-5 py-4 text-slate-700">
                      {reading.confirmed_reading ?? "-"}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded bg-stone-100 px-2 py-1 text-xs font-semibold text-slate-700">
                        {reading.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {reading.image_key ? (
                        <a
                          href={reading.image_key}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-teal-700 hover:text-teal-900"
                        >
                          View image
                        </a>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 disabled:bg-stone-100";

function ModeButton({
  active,
  label,
  onClick,
}: Readonly<{ active: boolean; label: string; onClick: () => void }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "h-9 rounded text-sm font-semibold",
        active ? "bg-teal-700 text-white" : "text-slate-700 hover:bg-stone-100",
      ].join(" ")}
    >
      {label}
    </button>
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

function FileField({
  onChange,
  selectedFile,
}: Readonly<{
  onChange: (file: File | null) => void;
  selectedFile: File | null;
}>) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-800">Meter image</span>
      <input
        type="file"
        accept="image/*"
        required
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className="mt-2 block w-full text-sm text-slate-700 file:mr-3 file:h-10 file:rounded file:border-0 file:bg-teal-700 file:px-4 file:text-sm file:font-semibold file:text-white hover:file:bg-teal-800"
      />
      <span className="mt-2 block min-h-5 text-xs text-slate-500">
        {selectedFile ? selectedFile.name : "No image selected"}
      </span>
    </label>
  );
}

function primaryTenantName(tenancy: TenancyWithOccupantsResponse | null): string {
  if (!tenancy) {
    return "No active tenancy";
  }

  const primary = tenancy.occupants.find((occupant) => occupant.role === "primary");
  return primary?.person?.full_name ?? "Primary tenant not assigned";
}

function calculateUnits(previous: string, current: string): number | null {
  const previousValue = Number(previous);
  const currentValue = Number(current);

  if (!Number.isFinite(previousValue) || !Number.isFinite(currentValue)) {
    return null;
  }

  if (currentValue < previousValue) {
    return null;
  }

  return currentValue - previousValue;
}
