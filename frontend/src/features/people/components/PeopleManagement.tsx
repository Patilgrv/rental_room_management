"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

import { useToast } from "@/components/feedback/AppFeedbackProvider";
import { getApiErrorMessage } from "@/lib/api/errors";
import { personService, roomService, tenancyService } from "@/lib/api/services";
import type {
  PersonCreateRequest,
  PersonResponse,
  PersonUpdateRequest,
} from "@/types/api/person";
import type { RoomResponse } from "@/types/api/room";
import type { OccupantResponse, TenancyWithOccupantsResponse } from "@/types/api/tenancy";

type ModalMode = "create" | "view" | "edit";

type PersonFormState = {
  full_name: string;
  phone: string;
  email: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  aadhaar_number: string;
};

type PersonFileState = {
  photo: File | null;
  aadhaarCard: File | null;
};

type PersonAssignment = {
  tenancy: TenancyWithOccupantsResponse;
  occupant: OccupantResponse;
  room: RoomResponse | null;
};

const emptyForm: PersonFormState = {
  full_name: "",
  phone: "",
  email: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  aadhaar_number: "",
};

const emptyFiles: PersonFileState = {
  photo: null,
  aadhaarCard: null,
};

export function PeopleManagement() {
  const toast = useToast();
  const [people, setPeople] = useState<PersonResponse[]>([]);
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [tenancies, setTenancies] = useState<TenancyWithOccupantsResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<PersonResponse | null>(null);
  const [statusTarget, setStatusTarget] = useState<PersonResponse | null>(null);
  const [form, setForm] = useState<PersonFormState>(emptyForm);
  const [files, setFiles] = useState<PersonFileState>(emptyFiles);

  const roomById = useMemo(() => new Map(rooms.map((room) => [room.id, room])), [rooms]);
  const currentAssignmentByPersonId = useMemo(
    () => buildCurrentAssignmentMap(tenancies, roomById),
    [roomById, tenancies],
  );

  const activePeople = people.filter((person) => person.active).length;
  const assignedPeople = people.filter((person) =>
    currentAssignmentByPersonId.has(person.id),
  ).length;

  useEffect(() => {
    void loadPageData();
  }, []);

  async function loadPageData() {
    setLoading(true);

    try {
      const [personList, roomList, tenancyList] = await Promise.all([
        personService.listPeople(false),
        roomService.listRooms(false),
        tenancyService.listTenancies(true),
      ]);
      setPeople(personList);
      setRooms(roomList);
      setTenancies(tenancyList);
    } catch (error) {
      toast.error("Unable to load people", getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setSelectedPerson(null);
    setForm(emptyForm);
    setFiles(emptyFiles);
    setModalMode("create");
  }

  function openViewModal(person: PersonResponse) {
    setSelectedPerson(person);
    setForm(personToForm(person));
    setFiles(emptyFiles);
    setModalMode("view");
  }

  function openEditModal(person: PersonResponse) {
    setSelectedPerson(person);
    setForm(personToForm(person));
    setFiles(emptyFiles);
    setModalMode("edit");
  }

  function closeModal() {
    if (saving) {
      return;
    }

    setModalMode(null);
    setSelectedPerson(null);
    setForm(emptyForm);
    setFiles(emptyFiles);
  }

  function updateField(field: keyof PersonFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateFile(field: keyof PersonFileState, file: File | null) {
    setFiles((current) => ({ ...current, [field]: file }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (modalMode === "view") {
      closeModal();
      return;
    }

    setSaving(true);

    try {
      let savedPerson: PersonResponse | null = null;

      if (modalMode === "create") {
        savedPerson = await personService.createPerson(formToCreateRequest(form));
        toast.success("Person created", "The tenant profile is ready for room assignment.");
      }

      if (modalMode === "edit" && selectedPerson) {
        savedPerson = await personService.updatePerson(
          selectedPerson.id,
          formToUpdateRequest(form),
        );
        toast.success("Person updated", "The tenant profile details were saved.");
      }

      if (savedPerson) {
        await uploadSelectedImages(savedPerson.id, files);
      }

      await loadPageData();
      setModalMode(null);
      setSelectedPerson(null);
      setForm(emptyForm);
      setFiles(emptyFiles);
    } catch (error) {
      toast.error("Unable to save person", getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function uploadSelectedImages(personId: string, selectedFiles: PersonFileState) {
    if (selectedFiles.photo) {
      await personService.uploadPhoto(personId, selectedFiles.photo);
    }

    if (selectedFiles.aadhaarCard) {
      await personService.uploadAadhaarCard(personId, selectedFiles.aadhaarCard);
    }
  }

  async function handleToggleActive(person: PersonResponse) {
    const nextActive = !person.active;
    setSaving(true);

    try {
      await personService.updatePerson(person.id, { active: nextActive });
      await loadPageData();
      setStatusTarget(null);
      toast.warning(
        nextActive ? "Person reactivated" : "Person deactivated",
        `${person.full_name} is now ${nextActive ? "active" : "inactive"}.`,
      );
    } catch (error) {
      toast.error("Unable to update person status", getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">People</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-950">People management</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Manage tenant profiles and see their current room assignment. Room linking still happens
            from the Tenancies screen.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Add person
        </button>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryTile label="Total people" value={String(people.length)} />
        <SummaryTile label="Active profiles" value={String(activePeople)} />
        <SummaryTile label="Currently assigned" value={String(assignedPeople)} />
      </section>

      <section className="overflow-hidden rounded border border-stone-300 bg-white shadow-sm">
        <div className="border-b border-stone-300 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-950">Tenant profiles</h2>
          <p className="mt-1 text-sm text-slate-600">
            Current room and role are derived from active tenancies.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Contact</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Emergency</th>
                <th className="px-5 py-3 font-semibold">Aadhaar</th>
                <th className="px-5 py-3 font-semibold">Current room</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {loading ? (
                <tr>
                  <td className="px-5 py-6 text-slate-600" colSpan={9}>
                    Loading people...
                  </td>
                </tr>
              ) : null}

              {!loading && people.length === 0 ? (
                <tr>
                  <td className="px-5 py-6 text-slate-600" colSpan={9}>
                    No people found. Use Add person to create a tenant profile.
                  </td>
                </tr>
              ) : null}

              {!loading
                ? people.map((person) => {
                    const assignment = currentAssignmentByPersonId.get(person.id);
                    return (
                      <tr key={person.id} className="hover:bg-stone-50">
                        <td className="px-5 py-4 font-medium text-slate-950">
                          {person.full_name}
                        </td>
                        <td className="px-5 py-4 text-slate-700">{person.phone ?? "-"}</td>
                        <td className="px-5 py-4 text-slate-700">{person.email ?? "-"}</td>
                        <td className="px-5 py-4 text-slate-700">
                          {formatEmergencyContact(person)}
                        </td>
                        <td className="px-5 py-4 text-slate-700">
                          {maskAadhaar(person.aadhaar_number)}
                        </td>
                        <td className="px-5 py-4 text-slate-700">
                          {assignment?.room?.room_number ?? "Not assigned"}
                        </td>
                        <td className="px-5 py-4 text-slate-700">
                          {assignment ? formatRole(assignment.occupant.role) : "-"}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge active={person.active} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-2">
                            <ActionButton label="View" onClick={() => openViewModal(person)} />
                            <ActionButton label="Edit" onClick={() => openEditModal(person)} />
                            <ActionButton
                              label={person.active ? "Deactivate" : "Reactivate"}
                              tone={person.active ? "danger" : "default"}
                              onClick={() => setStatusTarget(person)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                : null}
            </tbody>
          </table>
        </div>
      </section>

      {modalMode ? (
        <PersonModal
          assignment={
            selectedPerson ? currentAssignmentByPersonId.get(selectedPerson.id) ?? null : null
          }
          files={files}
          form={form}
          mode={modalMode}
          onCancel={closeModal}
          onChange={updateField}
          onFileChange={updateFile}
          onSubmit={handleSubmit}
          person={selectedPerson}
          saving={saving}
        />
      ) : null}

      {statusTarget ? (
        <ConfirmStatusDialog
          person={statusTarget}
          saving={saving}
          onCancel={() => setStatusTarget(null)}
          onConfirm={() => void handleToggleActive(statusTarget)}
        />
      ) : null}
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 read-only:bg-stone-100";

function SummaryTile({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="rounded border border-stone-300 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function ActionButton({
  label,
  onClick,
  tone = "default",
}: Readonly<{
  label: string;
  onClick: () => void;
  tone?: "default" | "danger";
}>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "rounded border px-3 py-1.5 text-xs font-semibold",
        tone === "danger"
          ? "border-red-200 text-red-700 hover:bg-red-50"
          : "border-stone-300 text-slate-700 hover:bg-stone-100",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

function StatusBadge({ active }: Readonly<{ active: boolean }>) {
  return (
    <span
      className={[
        "rounded px-2 py-1 text-xs font-semibold",
        active ? "bg-teal-50 text-teal-800" : "bg-stone-100 text-slate-600",
      ].join(" ")}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function PersonModal({
  assignment,
  files,
  form,
  mode,
  onCancel,
  onChange,
  onFileChange,
  onSubmit,
  person,
  saving,
}: Readonly<{
  assignment: PersonAssignment | null;
  files: PersonFileState;
  form: PersonFormState;
  mode: ModalMode;
  onCancel: () => void;
  onChange: (field: keyof PersonFormState, value: string) => void;
  onFileChange: (field: keyof PersonFileState, file: File | null) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  person: PersonResponse | null;
  saving: boolean;
}>) {
  const isReadOnly = mode === "view";
  const title =
    mode === "create" ? "Add person" : mode === "edit" ? "Edit person" : "View person";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <form
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded border border-stone-300 bg-white shadow-xl"
        onSubmit={onSubmit}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-b border-stone-300 px-5 py-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">People</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">{title}</h2>
          {person ? <p className="mt-1 text-sm text-slate-500">Person ID: {person.id}</p> : null}
        </div>

        <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
          <Field label="Full name">
            <input
              value={form.full_name}
              readOnly={isReadOnly}
              required
              maxLength={160}
              onChange={(event) => onChange("full_name", event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Contact number">
            <input
              value={form.phone}
              readOnly={isReadOnly}
              maxLength={40}
              onChange={(event) => onChange("phone", event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Email">
            <input
              value={form.email}
              readOnly={isReadOnly}
              type="email"
              onChange={(event) => onChange("email", event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Aadhaar number">
            <input
              value={form.aadhaar_number}
              readOnly={isReadOnly}
              minLength={12}
              maxLength={20}
              onChange={(event) => onChange("aadhaar_number", event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Emergency contact">
            <input
              value={form.emergency_contact_name}
              readOnly={isReadOnly}
              maxLength={160}
              onChange={(event) => onChange("emergency_contact_name", event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Emergency number">
            <input
              value={form.emergency_contact_phone}
              readOnly={isReadOnly}
              maxLength={40}
              onChange={(event) => onChange("emergency_contact_phone", event.target.value)}
              className={inputClass}
            />
          </Field>

          {!isReadOnly ? (
            <>
              <FileField
                label="Photo"
                selectedFile={files.photo}
                onChange={(file) => onFileChange("photo", file)}
              />

              <FileField
                label="Aadhaar card image"
                selectedFile={files.aadhaarCard}
                onChange={(file) => onFileChange("aadhaarCard", file)}
              />
            </>
          ) : null}
        </div>

        {mode === "view" ? (
          <>
            <div className="border-t border-stone-300 px-5 py-5">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Current assignment
              </h3>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                <DetailItem label="Room" value={assignment?.room?.room_number ?? "Not assigned"} />
                <DetailItem
                  label="Role"
                  value={assignment ? formatRole(assignment.occupant.role) : "-"}
                />
                <DetailItem label="Start date" value={assignment?.tenancy.start_date ?? "-"} />
              </dl>
            </div>

            <div className="border-t border-stone-300 px-5 py-5">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Documents
              </h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <ImagePreview label="Photo" url={person?.photo_url ?? null} />
                <ImagePreview label="Aadhaar card" url={person?.aadhaar_card_image_url ?? null} />
              </div>
            </div>
          </>
        ) : null}

        {isReadOnly ? (
          <div className="flex justify-end border-t border-stone-300 px-5 py-4">
            <button
              type="button"
              onClick={onCancel}
              className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Close
            </button>
          </div>
        ) : (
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
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

function ConfirmStatusDialog({
  onCancel,
  onConfirm,
  person,
  saving,
}: Readonly<{
  onCancel: () => void;
  onConfirm: () => void;
  person: PersonResponse;
  saving: boolean;
}>) {
  const nextActive = !person.active;
  const action = nextActive ? "reactivate" : "deactivate";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 px-4 py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        className="w-full max-w-md rounded border border-stone-300 bg-white shadow-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-b border-stone-300 px-5 py-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-700">
            Confirm status change
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            {nextActive ? "Reactivate person" : "Deactivate person"}
          </h2>
        </div>

        <div className="px-5 py-5">
          <p className="text-sm leading-6 text-slate-700">
            Do you want to {action} <span className="font-semibold">{person.full_name}</span>?
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            This only changes the profile status. Existing tenancy history remains unchanged.
          </p>
        </div>

        <div className="flex justify-end gap-3 border-t border-stone-300 px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="h-10 rounded border border-stone-300 px-4 text-sm font-semibold hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={saving}
            className={[
              "h-10 rounded px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400",
              nextActive ? "bg-teal-700 hover:bg-teal-800" : "bg-red-700 hover:bg-red-800",
            ].join(" ")}
          >
            {saving ? "Saving..." : nextActive ? "Reactivate" : "Deactivate"}
          </button>
        </div>
      </div>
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

function FileField({
  label,
  onChange,
  selectedFile,
}: Readonly<{
  label: string;
  onChange: (file: File | null) => void;
  selectedFile: File | null;
}>) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <input
        type="file"
        accept="image/*"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className="mt-2 block w-full text-sm text-slate-700 file:mr-3 file:h-10 file:rounded file:border-0 file:bg-teal-700 file:px-4 file:text-sm file:font-semibold file:text-white hover:file:bg-teal-800"
      />
      <span className="mt-2 block min-h-5 text-xs text-slate-500">
        {selectedFile ? selectedFile.name : "No image selected"}
      </span>
    </label>
  );
}

function DetailItem({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-slate-800">{value}</dd>
    </div>
  );
}

function ImagePreview({ label, url }: Readonly<{ label: string; url: string | null }>) {
  return (
    <div className="overflow-hidden rounded border border-stone-300 bg-stone-50">
      <div className="flex h-48 items-center justify-center bg-white">
        {url ? (
          <img
            src={url}
            alt={label}
            className="h-full w-full object-contain"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <span className="text-sm text-slate-500">No image uploaded</span>
        )}
      </div>
      <div className="border-t border-stone-300 px-3 py-2">
        <p className="text-sm font-medium text-slate-800">{label}</p>
      </div>
    </div>
  );
}

function buildCurrentAssignmentMap(
  tenancies: TenancyWithOccupantsResponse[],
  roomById: Map<string, RoomResponse>,
): Map<string, PersonAssignment> {
  const assignments = new Map<string, PersonAssignment>();

  tenancies
    .filter((tenancy) => tenancy.status === "active")
    .forEach((tenancy) => {
      tenancy.occupants
        .filter((occupant) => occupant.left_date === null)
        .forEach((occupant) => {
          assignments.set(occupant.person_id, {
            tenancy,
            occupant,
            room: roomById.get(tenancy.room_id) ?? null,
          });
        });
    });

  return assignments;
}

function personToForm(person: PersonResponse): PersonFormState {
  return {
    full_name: person.full_name,
    phone: person.phone ?? "",
    email: person.email ?? "",
    emergency_contact_name: person.emergency_contact_name ?? "",
    emergency_contact_phone: person.emergency_contact_phone ?? "",
    aadhaar_number: person.aadhaar_number ?? "",
  };
}

function formToCreateRequest(form: PersonFormState): PersonCreateRequest {
  return {
    full_name: form.full_name.trim(),
    phone: nullableText(form.phone),
    email: nullableText(form.email),
    emergency_contact_name: nullableText(form.emergency_contact_name),
    emergency_contact_phone: nullableText(form.emergency_contact_phone),
    aadhaar_number: nullableText(form.aadhaar_number),
  };
}

function formToUpdateRequest(form: PersonFormState): PersonUpdateRequest {
  return formToCreateRequest(form);
}

function nullableText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function formatEmergencyContact(person: PersonResponse): string {
  const name = person.emergency_contact_name;
  const phone = person.emergency_contact_phone;

  if (name && phone) {
    return `${name} - ${phone}`;
  }

  return name ?? phone ?? "-";
}

function maskAadhaar(value: string | null): string {
  if (!value) {
    return "-";
  }

  const compact = value.replace(/\s/g, "");
  return compact.length <= 4 ? "****" : `****${compact.slice(-4)}`;
}

function formatRole(role: "primary" | "occupant"): string {
  return role === "primary" ? "Primary" : "Occupant";
}
