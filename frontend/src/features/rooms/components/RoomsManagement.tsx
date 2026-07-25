"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

import { getApiErrorMessage } from "@/lib/api/errors";
import { propertyService, roomService } from "@/lib/api/services";
import type { PropertyResponse } from "@/types/api/property";
import type { RoomCreateRequest, RoomResponse, RoomUpdateRequest } from "@/types/api/room";

type ModalMode = "create" | "view" | "edit";

type RoomFormState = {
  property_id: string;
  room_number: string;
  default_rent: string;
  electricity_rate: string;
  billing_day: string;
  due_day: string;
};

const emptyForm: RoomFormState = {
  property_id: "",
  room_number: "",
  default_rent: "",
  electricity_rate: "",
  billing_day: "1",
  due_day: "5",
};

export function RoomsManagement() {
  const [properties, setProperties] = useState<PropertyResponse[]>([]);
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<RoomResponse | null>(null);
  const [form, setForm] = useState<RoomFormState>(emptyForm);

  const propertyNameById = useMemo(
    () => new Map(properties.map((property) => [property.id, property.name])),
    [properties],
  );

  useEffect(() => {
    void loadPageData();
  }, []);

  async function loadPageData() {
    setLoading(true);
    setMessage("");

    try {
      const [propertyList, roomList] = await Promise.all([
        propertyService.listProperties(),
        roomService.listRooms(false),
      ]);
      setProperties(propertyList);
      setRooms(roomList);
    } catch (error) {
      setMessage(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setSelectedRoom(null);
    setForm({
      ...emptyForm,
      property_id: properties[0]?.id ?? "",
    });
    setModalMode("create");
    setMessage("");
  }

  function openViewModal(room: RoomResponse) {
    setSelectedRoom(room);
    setForm(roomToForm(room));
    setModalMode("view");
    setMessage("");
  }

  function openEditModal(room: RoomResponse) {
    setSelectedRoom(room);
    setForm(roomToForm(room));
    setModalMode("edit");
    setMessage("");
  }

  function closeModal() {
    if (saving) {
      return;
    }

    setModalMode(null);
    setSelectedRoom(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (modalMode === "view") {
      closeModal();
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      let successMessage = "";

      if (modalMode === "create") {
        await roomService.createRoom(formToCreateRequest(form));
        successMessage = "Room created successfully.";
      }

      if (modalMode === "edit" && selectedRoom) {
        await roomService.updateRoom(selectedRoom.id, formToUpdateRequest(form));
        successMessage = "Room updated successfully.";
      }

      await loadPageData();
      setMessage(successMessage);
      setModalMode(null);
      setSelectedRoom(null);
      setForm(emptyForm);
    } catch (error) {
      setMessage(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleSoftDelete(room: RoomResponse) {
    const confirmed = window.confirm(
      `Delete ${room.room_number}? This will deactivate the room for now.`,
    );

    if (!confirmed) {
      return;
    }

    setMessage("");

    try {
      await roomService.updateRoom(room.id, { active: false });
      await loadPageData();
      setMessage("Room deactivated.");
    } catch (error) {
      setMessage(getApiErrorMessage(error));
    }
  }

  const activeRooms = rooms.filter((room) => room.active).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Rooms</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-950">Room management</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Create and manage room billing defaults used later for meter readings and invoices.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          disabled={loading || properties.length === 0}
        >
          Add room
        </button>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryTile label="Total rooms" value={String(rooms.length)} />
        <SummaryTile label="Active rooms" value={String(activeRooms)} />
        <SummaryTile label="Inactive rooms" value={String(rooms.length - activeRooms)} />
      </section>

      {message ? (
        <p className="rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {message}
        </p>
      ) : null}

      <section className="overflow-hidden rounded border border-stone-300 bg-white shadow-sm">
        <div className="border-b border-stone-300 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-950">Existing rooms</h2>
          <p className="mt-1 text-sm text-slate-600">
            Rooms are loaded from the backend. Delete currently deactivates a room.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Room</th>
                <th className="px-5 py-3 font-semibold">Property</th>
                <th className="px-5 py-3 font-semibold">Rent</th>
                <th className="px-5 py-3 font-semibold">Electricity rate</th>
                <th className="px-5 py-3 font-semibold">Billing day</th>
                <th className="px-5 py-3 font-semibold">Due day</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {loading ? (
                <tr>
                  <td className="px-5 py-6 text-slate-600" colSpan={8}>
                    Loading rooms...
                  </td>
                </tr>
              ) : null}

              {!loading && rooms.length === 0 ? (
                <tr>
                  <td className="px-5 py-6 text-slate-600" colSpan={8}>
                    No rooms found. Use Add room to create one.
                  </td>
                </tr>
              ) : null}

              {!loading
                ? rooms.map((room) => (
                    <tr key={room.id} className="hover:bg-stone-50">
                      <td className="px-5 py-4 font-medium text-slate-950">{room.room_number}</td>
                      <td className="px-5 py-4 text-slate-700">
                        {propertyNameById.get(room.property_id) ?? room.property_id}
                      </td>
                      <td className="px-5 py-4 text-slate-700">Rs {room.default_rent}</td>
                      <td className="px-5 py-4 text-slate-700">Rs {room.electricity_rate}</td>
                      <td className="px-5 py-4 text-slate-700">{room.billing_day}</td>
                      <td className="px-5 py-4 text-slate-700">{room.due_day}</td>
                      <td className="px-5 py-4">
                        <span
                          className={[
                            "rounded px-2 py-1 text-xs font-semibold",
                            room.active
                              ? "bg-teal-50 text-teal-800"
                              : "bg-stone-100 text-slate-600",
                          ].join(" ")}
                        >
                          {room.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <ActionButton label="View" onClick={() => openViewModal(room)} />
                          <ActionButton label="Edit" onClick={() => openEditModal(room)} />
                          <ActionButton
                            label="Delete"
                            tone="danger"
                            disabled={!room.active}
                            onClick={() => void handleSoftDelete(room)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                : null}
            </tbody>
          </table>
        </div>
      </section>

      {modalMode ? (
        <RoomModal
          mode={modalMode}
          form={form}
          properties={properties}
          saving={saving}
          selectedRoom={selectedRoom}
          onCancel={closeModal}
          onChange={setForm}
          onSubmit={handleSubmit}
        />
      ) : null}
    </div>
  );
}

function SummaryTile({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="rounded border border-stone-300 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function ActionButton({
  disabled = false,
  label,
  onClick,
  tone = "default",
}: Readonly<{
  disabled?: boolean;
  label: string;
  onClick: () => void;
  tone?: "default" | "danger";
}>) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={[
        "rounded border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50",
        tone === "danger"
          ? "border-red-200 text-red-700 hover:bg-red-50"
          : "border-stone-300 text-slate-700 hover:bg-stone-100",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

function RoomModal({
  form,
  mode,
  onCancel,
  onChange,
  onSubmit,
  properties,
  saving,
  selectedRoom,
}: Readonly<{
  form: RoomFormState;
  mode: ModalMode;
  onCancel: () => void;
  onChange: (nextForm: RoomFormState) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  properties: PropertyResponse[];
  saving: boolean;
  selectedRoom: RoomResponse | null;
}>) {
  const isReadOnly = mode === "view";
  const title = mode === "create" ? "Add room" : mode === "edit" ? "Edit room" : "View room";

  function updateField(field: keyof RoomFormState, value: string) {
    onChange({ ...form, [field]: value });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6">
      <form
        className="w-full max-w-2xl rounded border border-stone-300 bg-white shadow-xl"
        onSubmit={onSubmit}
      >
        <div className="border-b border-stone-300 px-5 py-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Rooms</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">{title}</h2>
          {selectedRoom ? (
            <p className="mt-1 text-sm text-slate-500">Room ID: {selectedRoom.id}</p>
          ) : null}
        </div>

        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <Field label="Property">
            <select
              value={form.property_id}
              disabled={isReadOnly || mode === "edit"}
              required
              onChange={(event) => updateField("property_id", event.target.value)}
              className="h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 disabled:bg-stone-100"
            >
              <option value="">Select property</option>
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Room number">
            <input
              value={form.room_number}
              readOnly={isReadOnly}
              required
              maxLength={40}
              onChange={(event) => updateField("room_number", event.target.value)}
              className="h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 read-only:bg-stone-100"
            />
          </Field>

          <Field label="Default rent">
            <input
              value={form.default_rent}
              readOnly={isReadOnly}
              required
              inputMode="decimal"
              onChange={(event) => updateField("default_rent", event.target.value)}
              className="h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 read-only:bg-stone-100"
            />
          </Field>

          <Field label="Electricity rate">
            <input
              value={form.electricity_rate}
              readOnly={isReadOnly}
              required
              inputMode="decimal"
              onChange={(event) => updateField("electricity_rate", event.target.value)}
              className="h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 read-only:bg-stone-100"
            />
          </Field>

          <Field label="Billing day">
            <input
              value={form.billing_day}
              readOnly={isReadOnly}
              required
              type="number"
              min={1}
              max={31}
              onChange={(event) => updateField("billing_day", event.target.value)}
              className="h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 read-only:bg-stone-100"
            />
          </Field>

          <Field label="Due day">
            <input
              value={form.due_day}
              readOnly={isReadOnly}
              required
              type="number"
              min={1}
              max={31}
              onChange={(event) => updateField("due_day", event.target.value)}
              className="h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 read-only:bg-stone-100"
            />
          </Field>
        </div>

        <div className="flex justify-end gap-3 border-t border-stone-300 px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded border border-stone-300 px-4 text-sm font-semibold hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isReadOnly ? "Close" : saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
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

function roomToForm(room: RoomResponse): RoomFormState {
  return {
    property_id: room.property_id,
    room_number: room.room_number,
    default_rent: room.default_rent,
    electricity_rate: room.electricity_rate,
    billing_day: String(room.billing_day),
    due_day: String(room.due_day),
  };
}

function formToCreateRequest(form: RoomFormState): RoomCreateRequest {
  return {
    property_id: form.property_id,
    room_number: form.room_number.trim(),
    default_rent: form.default_rent,
    electricity_rate: form.electricity_rate,
    billing_day: Number(form.billing_day),
    due_day: Number(form.due_day),
  };
}

function formToUpdateRequest(form: RoomFormState): RoomUpdateRequest {
  return {
    room_number: form.room_number.trim(),
    default_rent: form.default_rent,
    electricity_rate: form.electricity_rate,
    billing_day: Number(form.billing_day),
    due_day: Number(form.due_day),
  };
}
