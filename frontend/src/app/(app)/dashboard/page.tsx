import { BillingWorkflow } from "@/features/dashboard/components/BillingWorkflow";
import { DashboardStats } from "@/features/dashboard/components/DashboardStats";
import { RoomStatusTable } from "@/features/dashboard/components/RoomStatusTable";
import { dashboardStats, roomStatuses, workflowSteps } from "@/features/dashboard/data/mockDashboard";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Dashboard</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950">Monthly billing overview</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Mock owner dashboard showing the workflow we will later connect to the FastAPI backend.
        </p>
      </header>

      <DashboardStats stats={dashboardStats} />

      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <BillingWorkflow steps={workflowSteps} />
        <RoomStatusTable rooms={roomStatuses} />
      </div>
    </div>
  );
}
