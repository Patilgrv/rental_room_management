"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

import { useToast } from "@/components/feedback/AppFeedbackProvider";
import { getApiErrorMessage } from "@/lib/api/errors";
import { personService, roomService, tenancyService } from "@/lib/api/services";
import type { PersonCreateRequest, PersonResponse } from "@/types/api/person";
import type { RoomResponse } from "@/types/api/room";
import type {
  OccupantCreateRequest,
  OccupantResponse,
  TenancyWithOccupantsResponse,
} from "@/types/api/tenancy";

type TenantFormState = {
  full_name: string;
  phone: string;
  email: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  aadhaar_number: string;
};

type TenantFileState = {
  photo: File | null;
  aadhaarCard: File | null;
};

type AssignmentFormState = {
  room_id: string;
  person_id: string;
  role: "primary" | "occupant";
  relationship: string;
  start_date: string;
  agreed_rent: string;
  electricity_rate_override: string;
  deposit: string;
  expected_occupants: string;
  rent_responsible: boolean;
};

type LifecycleModal =
  | { mode: "view"; tenancy: TenancyWithOccupantsResponse }
  | { mode: "addOccupant"; tenancy: TenancyWithOccupantsResponse }
  | { mode: "endTenancy"; tenancy: TenancyWithOccupantsResponse };

type OccupantConfirmTarget = {
  action: "makePrimary" | "markLeft";
  occupant: OccupantResponse;
  tenancy: TenancyWithOccupantsResponse;
};

type AddOccupantFormState = {
  person_id: string;
  role: "primary" | "occupant";
  relationship: string;
  joined_date: string;
  rent_responsible: boolean;
};

type EndTenancyFormState = {
  end_date: string;
};

const emptyTenantForm: TenantFormState = {
  full_name: "",
  phone: "",
  email: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  aadhaar_number: "",
};

const emptyTenantFiles: TenantFileState = {
  photo: null,
  aadhaarCard: null,
};

const today = new Date().toISOString().slice(0, 10);

const emptyAssignmentForm: AssignmentFormState = {
  room_id: "",
  person_id: "",
  role: "primary",
  relationship: "",
  start_date: today,
  agreed_rent: "",
  electricity_rate_override: "",
  deposit: "0.00",
  expected_occupants: "1",
  rent_responsible: true,
};

const emptyAddOccupantForm: AddOccupantFormState = {
  person_id: "",
  role: "occupant",
  relationship: "",
  joined_date: today,
  rent_responsible: false,
};

const emptyEndTenancyForm: EndTenancyFormState = {
  end_date: today,
};

export function TenantOnboarding() {
  const toast = useToast();
  const [people, setPeople] = useState<PersonResponse[]>([]);
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [tenancies, setTenancies] = useState<TenancyWithOccupantsResponse[]>([]);
  const [tenantForm, setTenantForm] = useState<TenantFormState>(emptyTenantForm);
  const [tenantFiles, setTenantFiles] = useState<TenantFileState>(emptyTenantFiles);
  const [assignmentForm, setAssignmentForm] = useState<AssignmentFormState>(emptyAssignmentForm);
  const [lifecycleModal, setLifecycleModal] = useState<LifecycleModal | null>(null);
  const [occupantConfirmTarget, setOccupantConfirmTarget] =
    useState<OccupantConfirmTarget | null>(null);
  const [addOccupantForm, setAddOccupantForm] =
    useState<AddOccupantFormState>(emptyAddOccupantForm);
  const [endTenancyForm, setEndTenancyForm] =
    useState<EndTenancyFormState>(emptyEndTenancyForm);
  const [loading, setLoading] = useState(true);
  const [savingTenant, setSavingTenant] = useState(false);
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [savingLifecycle, setSavingLifecycle] = useState(false);

  const roomById = useMemo(() => new Map(rooms.map((room) => [room.id, room])), [rooms]);
  const activeTenancyByRoomId = useMemo(
    () =>
      new Map(
        tenancies
          .filter((tenancy) => tenancy.status === "active")
          .map((tenancy) => [tenancy.room_id, tenancy]),
      ),
    [tenancies],
  );

  const activeRooms = rooms.filter((room) => room.active);
  const unassignedRooms = activeRooms.filter((room) => !activeTenancyByRoomId.has(room.id));

  useEffect(() => {
    void loadPageData();
  }, []);

  async function loadPageData() {
    setLoading(true);

    try {
      const [personList, roomList, tenancyList] = await Promise.all([
        personService.listPeople(false),
        roomService.listRooms(false),
        tenancyService.listTenancies(false),
      ]);
      setPeople(personList);
      setRooms(roomList);
      setTenancies(tenancyList);
      setAssignmentForm((current) => ({
        ...current,
        ...nextRoomSelectionDefaults(current, roomList, tenancyList),
        person_id: current.person_id || personList.find((person) => person.active)?.id || "",
      }));
    } catch (error) {
      toast.error("Unable to load tenant data", getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function updateTenantField(field: keyof TenantFormState, value: string) {
    setTenantForm((current) => ({ ...current, [field]: value }));
  }

  function updateTenantFile(field: keyof TenantFileState, file: File | null) {
    setTenantFiles((current) => ({ ...current, [field]: file }));
  }

  function updateAssignmentField(field: keyof AssignmentFormState, value: string | boolean) {
    setAssignmentForm((current) => ({ ...current, [field]: value }));
  }

  function updateAddOccupantField(field: keyof AddOccupantFormState, value: string | boolean) {
    setAddOccupantForm((current) => ({ ...current, [field]: value }));
  }

  function openLifecycleModal(mode: LifecycleModal["mode"], tenancy: TenancyWithOccupantsResponse) {
    setLifecycleModal({ mode, tenancy });

    if (mode === "addOccupant") {
      setAddOccupantForm({
        ...emptyAddOccupantForm,
        joined_date: tenancy.start_date,
        person_id: people.find((person) => person.active)?.id ?? "",
      });
    }

    if (mode === "endTenancy") {
      setEndTenancyForm(emptyEndTenancyForm);
    }
  }

  function closeLifecycleModal() {
    if (savingLifecycle) {
      return;
    }

    setLifecycleModal(null);
    setAddOccupantForm(emptyAddOccupantForm);
    setEndTenancyForm(emptyEndTenancyForm);
  }

  async function handleCreateTenant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingTenant(true);

    try {
      const person = await personService.createPerson(formToPersonCreateRequest(tenantForm));
      await uploadTenantImages(person.id, tenantFiles);
      const [personList, tenancyList] = await Promise.all([
        personService.listPeople(false),
        tenancyService.listTenancies(false),
      ]);
      setPeople(personList);
      setTenancies(tenancyList);
      setTenantForm(emptyTenantForm);
      setTenantFiles(emptyTenantFiles);
      setAssignmentForm((current) => ({ ...current, person_id: person.id }));
      toast.success(
        "Tenant profile created",
        "You can now assign this tenant to a room.",
      );
    } catch (error) {
      toast.error("Unable to save tenant", getApiErrorMessage(error));
    } finally {
      setSavingTenant(false);
    }
  }

  async function uploadTenantImages(personId: string, selectedFiles: TenantFileState) {
    if (selectedFiles.photo) {
      await personService.uploadPhoto(personId, selectedFiles.photo);
    }

    if (selectedFiles.aadhaarCard) {
      await personService.uploadAadhaarCard(personId, selectedFiles.aadhaarCard);
    }
  }

  async function handleAssignTenant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingAssignment(true);

    try {
      const existingTenancy = activeTenancyByRoomId.get(assignmentForm.room_id);
      const occupantPayload = formToOccupantCreateRequest(assignmentForm);

      if (existingTenancy) {
        await tenancyService.addOccupant(existingTenancy.id, occupantPayload);
        toast.success("Tenant added", "The tenant is linked to this room tenancy.");
      } else {
        await tenancyService.createTenancy({
          room_id: assignmentForm.room_id,
          start_date: assignmentForm.start_date,
          agreed_rent: assignmentForm.agreed_rent,
          electricity_rate_override: nullableText(assignmentForm.electricity_rate_override),
          deposit: assignmentForm.deposit || "0.00",
          expected_occupants: Number(assignmentForm.expected_occupants),
          primary_person_id:
            assignmentForm.role === "primary" ? assignmentForm.person_id : null,
        });

        if (assignmentForm.role !== "primary") {
          const createdTenancy = await tenancyService.getActiveRoomTenancy(assignmentForm.room_id);
          if (createdTenancy) {
            await tenancyService.addOccupant(createdTenancy.id, occupantPayload);
          }
        }

        toast.success("Room tenancy created", "The tenant is now linked to the room.");
      }

      const tenancyList = await tenancyService.listTenancies(false);
      setTenancies(tenancyList);
      setAssignmentForm((current) => ({
        ...current,
        room_id: firstAssignableRoom(rooms, tenancyList)?.id ?? current.room_id,
      }));
    } catch (error) {
      toast.error("Unable to assign tenant", getApiErrorMessage(error));
    } finally {
      setSavingAssignment(false);
    }
  }

  async function handleAddOccupant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!lifecycleModal || lifecycleModal.mode !== "addOccupant") {
      return;
    }

    setSavingLifecycle(true);

    try {
      await tenancyService.addOccupant(lifecycleModal.tenancy.id, {
        person_id: addOccupantForm.person_id,
        role: addOccupantForm.role,
        relationship: nullableText(addOccupantForm.relationship),
        joined_date: addOccupantForm.joined_date,
        rent_responsible: addOccupantForm.rent_responsible,
      });
      await reloadTenancies();
      setLifecycleModal(null);
      toast.success("Occupant added", "The person is now linked to this room tenancy.");
    } catch (error) {
      toast.error("Unable to add occupant", getApiErrorMessage(error));
    } finally {
      setSavingLifecycle(false);
    }
  }

  async function handleEndTenancy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!lifecycleModal || lifecycleModal.mode !== "endTenancy") {
      return;
    }

    setSavingLifecycle(true);

    try {
      await tenancyService.endTenancy(lifecycleModal.tenancy.id, {
        end_date: endTenancyForm.end_date,
      });
      await reloadTenancies();
      setLifecycleModal(null);
      toast.warning("Tenancy ended", "The room is now available for a future tenancy.");
    } catch (error) {
      toast.error("Unable to end tenancy", getApiErrorMessage(error));
    } finally {
      setSavingLifecycle(false);
    }
  }

  async function handleConfirmOccupantAction(target: OccupantConfirmTarget) {
    setSavingLifecycle(true);

    try {
      if (target.action === "makePrimary") {
        await tenancyService.updateOccupant(target.tenancy.id, target.occupant.person_id, {
          role: "primary",
        });
        toast.success("Primary tenant updated", "This occupant is now the primary tenant.");
      }

      if (target.action === "markLeft") {
        await tenancyService.updateOccupant(target.tenancy.id, target.occupant.person_id, {
          left_date: today,
        });
        toast.warning("Occupant marked left", "The occupant remains in tenancy history.");
      }

      const tenancyList = await reloadTenancies();
      const updatedTenancy = tenancyList.find((tenancy) => tenancy.id === target.tenancy.id);
      if (updatedTenancy && lifecycleModal?.tenancy.id === updatedTenancy.id) {
        setLifecycleModal({ ...lifecycleModal, tenancy: updatedTenancy });
      }
      setOccupantConfirmTarget(null);
    } catch (error) {
      toast.error("Unable to update occupant", getApiErrorMessage(error));
    } finally {
      setSavingLifecycle(false);
    }
  }

  async function reloadTenancies(): Promise<TenancyWithOccupantsResponse[]> {
    const tenancyList = await tenancyService.listTenancies(false);
    setTenancies(tenancyList);
    return tenancyList;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
          Tenant onboarding
        </p>
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Link tenants to rooms</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Create the tenant profile first, then attach that person to a room tenancy. One room can
            have multiple occupants, with one marked as primary.
          </p>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryTile label="Tenant profiles" value={String(people.length)} />
        <SummaryTile label="Active room tenancies" value={String(activeTenancies(tenancies))} />
        <SummaryTile label="Unassigned rooms" value={String(unassignedRooms.length)} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className="rounded border border-stone-300 bg-white shadow-sm">
          <div className="border-b border-stone-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-950">Tenant profile</h2>
            <p className="mt-1 text-sm text-slate-600">
              Personal, emergency, and document reference details.
            </p>
          </div>

          <form className="grid gap-4 px-5 py-5 sm:grid-cols-2" onSubmit={handleCreateTenant}>
            <Field label="Full name">
              <input
                value={tenantForm.full_name}
                required
                maxLength={160}
                onChange={(event) => updateTenantField("full_name", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Contact number">
              <input
                value={tenantForm.phone}
                maxLength={40}
                onChange={(event) => updateTenantField("phone", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Email">
              <input
                value={tenantForm.email}
                type="email"
                onChange={(event) => updateTenantField("email", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Aadhaar number">
              <input
                value={tenantForm.aadhaar_number}
                minLength={12}
                maxLength={20}
                onChange={(event) => updateTenantField("aadhaar_number", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Emergency contact">
              <input
                value={tenantForm.emergency_contact_name}
                maxLength={160}
                onChange={(event) =>
                  updateTenantField("emergency_contact_name", event.target.value)
                }
                className={inputClass}
              />
            </Field>

            <Field label="Emergency number">
              <input
                value={tenantForm.emergency_contact_phone}
                maxLength={40}
                onChange={(event) =>
                  updateTenantField("emergency_contact_phone", event.target.value)
                }
                className={inputClass}
              />
            </Field>

            <FileField
              label="Photo"
              selectedFile={tenantFiles.photo}
              onChange={(file) => updateTenantFile("photo", file)}
            />

            <FileField
              label="Aadhaar card image"
              selectedFile={tenantFiles.aadhaarCard}
              onChange={(file) => updateTenantFile("aadhaarCard", file)}
            />

            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                disabled={savingTenant}
                className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {savingTenant ? "Saving..." : "Save tenant"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded border border-stone-300 bg-white shadow-sm">
          <div className="border-b border-stone-300 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-950">Room assignment</h2>
            <p className="mt-1 text-sm text-slate-600">
              Create the active room tenancy or add another occupant to an existing tenancy.
            </p>
          </div>

          <form className="grid gap-4 px-5 py-5 sm:grid-cols-2" onSubmit={handleAssignTenant}>
            <Field label="Room">
              <select
                value={assignmentForm.room_id}
                required
                onChange={(event) => {
                  const room = roomById.get(event.target.value);
                  updateAssignmentField("room_id", event.target.value);
                  if (room) {
                    updateAssignmentField("agreed_rent", room.default_rent);
                  }
                }}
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

            <Field label="Tenant">
              <select
                value={assignmentForm.person_id}
                required
                onChange={(event) => updateAssignmentField("person_id", event.target.value)}
                className={inputClass}
              >
                <option value="">Select tenant</option>
                {people
                  .filter((person) => person.active)
                  .map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.full_name}
                    </option>
                  ))}
              </select>
            </Field>

            <Field label="Role">
              <select
                value={assignmentForm.role}
                onChange={(event) =>
                  updateAssignmentField("role", event.target.value as "primary" | "occupant")
                }
                className={inputClass}
              >
                <option value="primary">Primary tenant</option>
                <option value="occupant">Occupant</option>
              </select>
            </Field>

            <Field label="Relationship">
              <input
                value={assignmentForm.relationship}
                maxLength={80}
                onChange={(event) => updateAssignmentField("relationship", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Start date">
              <input
                value={assignmentForm.start_date}
                required
                type="date"
                onChange={(event) => updateAssignmentField("start_date", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Agreed rent">
              <input
                value={assignmentForm.agreed_rent}
                required
                inputMode="decimal"
                onChange={(event) => updateAssignmentField("agreed_rent", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Electricity override">
              <input
                value={assignmentForm.electricity_rate_override}
                inputMode="decimal"
                onChange={(event) =>
                  updateAssignmentField("electricity_rate_override", event.target.value)
                }
                className={inputClass}
              />
            </Field>

            <Field label="Deposit">
              <input
                value={assignmentForm.deposit}
                required
                inputMode="decimal"
                onChange={(event) => updateAssignmentField("deposit", event.target.value)}
                className={inputClass}
              />
            </Field>

            <Field label="Expected occupants">
              <input
                value={assignmentForm.expected_occupants}
                required
                type="number"
                min={1}
                onChange={(event) => updateAssignmentField("expected_occupants", event.target.value)}
                className={inputClass}
              />
            </Field>

            <label className="mt-7 flex h-11 items-center gap-3 rounded border border-stone-300 px-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={assignmentForm.rent_responsible}
                onChange={(event) =>
                  updateAssignmentField("rent_responsible", event.target.checked)
                }
              />
              Rent responsible
            </label>

            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                disabled={
                  loading || savingAssignment || people.length === 0 || activeRooms.length === 0
                }
                className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {savingAssignment ? "Assigning..." : "Assign to room"}
              </button>
            </div>
          </form>
        </section>
      </div>

      <section className="overflow-hidden rounded border border-stone-300 bg-white shadow-sm">
        <div className="border-b border-stone-300 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-950">Current and past assignments</h2>
          <p className="mt-1 text-sm text-slate-600">
            Occupants are grouped under the tenancy period for each room.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Room</th>
                <th className="px-5 py-3 font-semibold">Primary tenant</th>
                <th className="px-5 py-3 font-semibold">Occupants</th>
                <th className="px-5 py-3 font-semibold">Rent</th>
                <th className="px-5 py-3 font-semibold">Start</th>
                <th className="px-5 py-3 font-semibold">End</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {loading ? (
                <tr>
                  <td className="px-5 py-6 text-slate-600" colSpan={8}>
                    Loading tenant assignments...
                  </td>
                </tr>
              ) : null}

              {!loading && tenancies.length === 0 ? (
                <tr>
                  <td className="px-5 py-6 text-slate-600" colSpan={8}>
                    No tenant assignments found.
                  </td>
                </tr>
              ) : null}

              {!loading
                ? tenancies.map((tenancy) => {
                    const primary = tenancy.occupants.find((occupant) => occupant.role === "primary");
                    const occupants = tenancy.occupants.filter(
                      (occupant) => occupant.role !== "primary",
                    );
                    return (
                      <tr key={tenancy.id} className="hover:bg-stone-50">
                        <td className="px-5 py-4 font-medium text-slate-950">
                          {roomById.get(tenancy.room_id)?.room_number ?? tenancy.room_id}
                        </td>
                        <td className="px-5 py-4 text-slate-700">
                          {primary?.person?.full_name ?? "Not assigned"}
                        </td>
                        <td className="px-5 py-4 text-slate-700">
                          {occupants.length > 0
                            ? occupants
                                .map((occupant) => occupant.person?.full_name ?? occupant.person_id)
                                .join(", ")
                            : "None"}
                        </td>
                        <td className="px-5 py-4 text-slate-700">Rs {tenancy.agreed_rent}</td>
                        <td className="px-5 py-4 text-slate-700">{tenancy.start_date}</td>
                        <td className="px-5 py-4 text-slate-700">{tenancy.end_date ?? "-"}</td>
                        <td className="px-5 py-4">
                          <span
                            className={[
                              "rounded px-2 py-1 text-xs font-semibold",
                              tenancy.status === "active"
                                ? "bg-teal-50 text-teal-800"
                                : "bg-stone-100 text-slate-600",
                            ].join(" ")}
                          >
                            {tenancy.status}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-2">
                            <ActionButton
                              label="View"
                              onClick={() => openLifecycleModal("view", tenancy)}
                            />
                            <ActionButton
                              label="Add occupant"
                              disabled={tenancy.status !== "active"}
                              onClick={() => openLifecycleModal("addOccupant", tenancy)}
                            />
                            <ActionButton
                              label="End"
                              disabled={tenancy.status !== "active"}
                              tone="danger"
                              onClick={() => openLifecycleModal("endTenancy", tenancy)}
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

      {lifecycleModal ? (
        <LifecycleModal
          addOccupantForm={addOccupantForm}
          availablePeople={people.filter((person) => person.active)}
          endTenancyForm={endTenancyForm}
          modal={lifecycleModal}
          roomName={roomById.get(lifecycleModal.tenancy.room_id)?.room_number ?? "Unknown room"}
          saving={savingLifecycle}
          onAddOccupantSubmit={handleAddOccupant}
          onCancel={closeLifecycleModal}
          onEndTenancyChange={(value) => setEndTenancyForm({ end_date: value })}
          onEndTenancySubmit={handleEndTenancy}
          onOccupantAction={(target) => setOccupantConfirmTarget(target)}
          onUpdateAddOccupant={updateAddOccupantField}
        />
      ) : null}

      {occupantConfirmTarget ? (
        <OccupantConfirmDialog
          target={occupantConfirmTarget}
          saving={savingLifecycle}
          onCancel={() => setOccupantConfirmTarget(null)}
          onConfirm={() => void handleConfirmOccupantAction(occupantConfirmTarget)}
        />
      ) : null}
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded border border-stone-300 px-3 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100 disabled:bg-stone-100";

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

function LifecycleModal({
  addOccupantForm,
  availablePeople,
  endTenancyForm,
  modal,
  onAddOccupantSubmit,
  onCancel,
  onEndTenancyChange,
  onEndTenancySubmit,
  onOccupantAction,
  onUpdateAddOccupant,
  roomName,
  saving,
}: Readonly<{
  addOccupantForm: AddOccupantFormState;
  availablePeople: PersonResponse[];
  endTenancyForm: EndTenancyFormState;
  modal: LifecycleModal;
  onAddOccupantSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  onEndTenancyChange: (value: string) => void;
  onEndTenancySubmit: (event: FormEvent<HTMLFormElement>) => void;
  onOccupantAction: (target: OccupantConfirmTarget) => void;
  onUpdateAddOccupant: (field: keyof AddOccupantFormState, value: string | boolean) => void;
  roomName: string;
  saving: boolean;
}>) {
  const title =
    modal.mode === "view"
      ? "Tenancy details"
      : modal.mode === "addOccupant"
        ? "Add occupant"
        : "End tenancy";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded border border-stone-300 bg-white shadow-xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-b border-stone-300 px-5 py-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
            {roomName}
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">Tenancy ID: {modal.tenancy.id}</p>
        </div>

        {modal.mode === "view" ? (
          <TenancyDetailView
            modal={modal}
            roomName={roomName}
            onCancel={onCancel}
            onOccupantAction={onOccupantAction}
          />
        ) : null}

        {modal.mode === "addOccupant" ? (
          <AddOccupantForm
            availablePeople={availablePeople}
            form={addOccupantForm}
            existingOccupants={modal.tenancy.occupants}
            saving={saving}
            onCancel={onCancel}
            onSubmit={onAddOccupantSubmit}
            onUpdate={onUpdateAddOccupant}
          />
        ) : null}

        {modal.mode === "endTenancy" ? (
          <EndTenancyForm
            form={endTenancyForm}
            saving={saving}
            onCancel={onCancel}
            onChange={onEndTenancyChange}
            onSubmit={onEndTenancySubmit}
          />
        ) : null}
      </div>
    </div>
  );
}

function TenancyDetailView({
  modal,
  onCancel,
  onOccupantAction,
  roomName,
}: Readonly<{
  modal: Extract<LifecycleModal, { mode: "view" }>;
  onCancel: () => void;
  onOccupantAction: (target: OccupantConfirmTarget) => void;
  roomName: string;
}>) {
  return (
    <>
      <dl className="grid gap-4 px-5 py-5 text-sm sm:grid-cols-4">
        <DetailItem label="Room" value={roomName} />
        <DetailItem label="Rent" value={`Rs ${modal.tenancy.agreed_rent}`} />
        <DetailItem label="Start date" value={modal.tenancy.start_date} />
        <DetailItem label="Status" value={modal.tenancy.status} />
      </dl>

      <div className="border-t border-stone-300 px-5 py-5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Occupants
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2 font-semibold">Name</th>
                <th className="px-3 py-2 font-semibold">Role</th>
                <th className="px-3 py-2 font-semibold">Joined</th>
                <th className="px-3 py-2 font-semibold">Left</th>
                <th className="px-3 py-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {modal.tenancy.occupants.map((occupant) => {
                const isActive = occupant.left_date === null && modal.tenancy.status === "active";
                return (
                  <tr key={occupant.person_id}>
                    <td className="px-3 py-3 text-slate-800">
                      {occupant.person?.full_name ?? occupant.person_id}
                    </td>
                    <td className="px-3 py-3 text-slate-700">{formatRole(occupant.role)}</td>
                    <td className="px-3 py-3 text-slate-700">{occupant.joined_date}</td>
                    <td className="px-3 py-3 text-slate-700">{occupant.left_date ?? "-"}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        <ActionButton
                          label="Make primary"
                          disabled={!isActive || occupant.role === "primary"}
                          onClick={() =>
                            onOccupantAction({
                              action: "makePrimary",
                              occupant,
                              tenancy: modal.tenancy,
                            })
                          }
                        />
                        <ActionButton
                          label="Mark left"
                          disabled={!isActive}
                          tone="danger"
                          onClick={() =>
                            onOccupantAction({
                              action: "markLeft",
                              occupant,
                              tenancy: modal.tenancy,
                            })
                          }
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end border-t border-stone-300 px-5 py-4">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          Close
        </button>
      </div>
    </>
  );
}

function AddOccupantForm({
  availablePeople,
  existingOccupants,
  form,
  onCancel,
  onSubmit,
  onUpdate,
  saving,
}: Readonly<{
  availablePeople: PersonResponse[];
  existingOccupants: OccupantResponse[];
  form: AddOccupantFormState;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onUpdate: (field: keyof AddOccupantFormState, value: string | boolean) => void;
  saving: boolean;
}>) {
  const currentOccupantIds = new Set(
    existingOccupants
      .filter((occupant) => occupant.left_date === null)
      .map((occupant) => occupant.person_id),
  );
  const selectablePeople = availablePeople.filter((person) => !currentOccupantIds.has(person.id));

  return (
    <form className="grid gap-4 px-5 py-5 sm:grid-cols-2" onSubmit={onSubmit}>
      <Field label="Person">
        <select
          value={form.person_id}
          required
          onChange={(event) => onUpdate("person_id", event.target.value)}
          className={inputClass}
        >
          <option value="">Select person</option>
          {selectablePeople.map((person) => (
            <option key={person.id} value={person.id}>
              {person.full_name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Role">
        <select
          value={form.role}
          onChange={(event) => onUpdate("role", event.target.value as "primary" | "occupant")}
          className={inputClass}
        >
          <option value="occupant">Occupant</option>
          <option value="primary">Primary tenant</option>
        </select>
      </Field>

      <Field label="Relationship">
        <input
          value={form.relationship}
          maxLength={80}
          onChange={(event) => onUpdate("relationship", event.target.value)}
          className={inputClass}
        />
      </Field>

      <Field label="Joined date">
        <input
          value={form.joined_date}
          required
          type="date"
          onChange={(event) => onUpdate("joined_date", event.target.value)}
          className={inputClass}
        />
      </Field>

      <label className="mt-7 flex h-11 items-center gap-3 rounded border border-stone-300 px-3 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={form.rent_responsible}
          onChange={(event) => onUpdate("rent_responsible", event.target.checked)}
        />
        Rent responsible
      </label>

      <div className="flex justify-end gap-3 sm:col-span-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="h-10 rounded border border-stone-300 px-4 text-sm font-semibold hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || selectablePeople.length === 0}
          className="h-10 rounded bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {saving ? "Saving..." : "Add occupant"}
        </button>
      </div>
    </form>
  );
}

function EndTenancyForm({
  form,
  onCancel,
  onChange,
  onSubmit,
  saving,
}: Readonly<{
  form: EndTenancyFormState;
  onCancel: () => void;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
}>) {
  return (
    <form className="px-5 py-5" onSubmit={onSubmit}>
      <p className="text-sm leading-6 text-slate-700">
        Ending this tenancy will mark the tenancy as ended and close active occupants with the same
        end date.
      </p>

      <div className="mt-4 max-w-xs">
        <Field label="End date">
          <input
            value={form.end_date}
            required
            type="date"
            onChange={(event) => onChange(event.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="mt-5 flex justify-end gap-3 border-t border-stone-300 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="h-10 rounded border border-stone-300 px-4 text-sm font-semibold hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-10 rounded bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {saving ? "Ending..." : "End tenancy"}
        </button>
      </div>
    </form>
  );
}

function OccupantConfirmDialog({
  onCancel,
  onConfirm,
  saving,
  target,
}: Readonly<{
  onCancel: () => void;
  onConfirm: () => void;
  saving: boolean;
  target: OccupantConfirmTarget;
}>) {
  const occupantName = target.occupant.person?.full_name ?? target.occupant.person_id;
  const isPrimaryAction = target.action === "makePrimary";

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
            Confirm occupant update
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            {isPrimaryAction ? "Make primary tenant" : "Mark occupant left"}
          </h2>
        </div>

        <div className="px-5 py-5">
          <p className="text-sm leading-6 text-slate-700">
            {isPrimaryAction
              ? `Make ${occupantName} the primary tenant for this room?`
              : `Mark ${occupantName} as left today?`}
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
              isPrimaryAction ? "bg-teal-700 hover:bg-teal-800" : "bg-red-700 hover:bg-red-800",
            ].join(" ")}
          >
            {saving ? "Saving..." : isPrimaryAction ? "Make primary" : "Mark left"}
          </button>
        </div>
      </div>
    </div>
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

function firstAssignableRoom(
  rooms: RoomResponse[],
  tenancies: TenancyWithOccupantsResponse[],
): RoomResponse | null {
  const activeTenancyRoomIds = new Set(
    tenancies.filter((tenancy) => tenancy.status === "active").map((tenancy) => tenancy.room_id),
  );

  return rooms.find((room) => room.active && !activeTenancyRoomIds.has(room.id)) ?? null;
}

function nextRoomSelectionDefaults(
  current: AssignmentFormState,
  rooms: RoomResponse[],
  tenancies: TenancyWithOccupantsResponse[],
): Partial<AssignmentFormState> {
  if (current.room_id) {
    return {};
  }

  const room = firstAssignableRoom(rooms, tenancies);
  if (!room) {
    return { room_id: "" };
  }

  return {
    room_id: room.id,
    agreed_rent: current.agreed_rent || room.default_rent,
    electricity_rate_override: current.electricity_rate_override || room.electricity_rate,
  };
}

function activeTenancies(tenancies: TenancyWithOccupantsResponse[]): number {
  return tenancies.filter((tenancy) => tenancy.status === "active").length;
}

function formToPersonCreateRequest(form: TenantFormState): PersonCreateRequest {
  return {
    full_name: form.full_name.trim(),
    phone: nullableText(form.phone),
    email: nullableText(form.email),
    emergency_contact_name: nullableText(form.emergency_contact_name),
    emergency_contact_phone: nullableText(form.emergency_contact_phone),
    aadhaar_number: nullableText(form.aadhaar_number),
  };
}

function formToOccupantCreateRequest(form: AssignmentFormState): OccupantCreateRequest {
  return {
    person_id: form.person_id,
    role: form.role,
    relationship: nullableText(form.relationship),
    joined_date: form.start_date,
    rent_responsible: form.rent_responsible,
  };
}

function nullableText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function formatRole(role: "primary" | "occupant"): string {
  return role === "primary" ? "Primary" : "Occupant";
}
