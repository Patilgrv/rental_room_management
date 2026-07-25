type RoomStatus = {
  room: string;
  tenant: string;
  rent: string;
  lastReading: string;
  nextDueDate: string;
  status: string;
};

const statusTone: Record<string, string> = {
  Ready: "bg-teal-50 text-teal-800",
  "Needs reading": "bg-amber-50 text-amber-800",
  Vacant: "bg-stone-100 text-slate-600",
};

export function RoomStatusTable({ rooms }: Readonly<{ rooms: RoomStatus[] }>) {
  return (
    <section className="overflow-hidden rounded border border-stone-300 bg-white shadow-sm">
      <div className="border-b border-stone-300 px-5 py-4">
        <h2 className="text-lg font-semibold text-slate-950">Room status</h2>
        <p className="mt-1 text-sm text-slate-600">Mock data for layout and navigation testing</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="bg-stone-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Room</th>
              <th className="px-5 py-3 font-semibold">Tenant</th>
              <th className="px-5 py-3 font-semibold">Rent</th>
              <th className="px-5 py-3 font-semibold">Last reading</th>
              <th className="px-5 py-3 font-semibold">Next due</th>
              <th className="px-5 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {rooms.map((room) => (
              <tr key={room.room} className="hover:bg-stone-50">
                <td className="px-5 py-4 font-medium text-slate-950">{room.room}</td>
                <td className="px-5 py-4 text-slate-700">{room.tenant}</td>
                <td className="px-5 py-4 text-slate-700">{room.rent}</td>
                <td className="px-5 py-4 font-mono text-slate-700">{room.lastReading}</td>
                <td className="px-5 py-4 text-slate-700">{room.nextDueDate}</td>
                <td className="px-5 py-4">
                  <span
                    className={[
                      "rounded px-2 py-1 text-xs font-semibold",
                      statusTone[room.status] ?? "bg-stone-100 text-slate-600",
                    ].join(" ")}
                  >
                    {room.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
