import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";

export default function TenanciesPage() {
  return (
    <PlaceholderPage
      title="Tenancies"
      description="Tenancy start/end dates, occupants, and primary tenant rules will live here."
      items={["Room", "Primary tenant", "Start date", "Agreed rent", "Occupants"]}
    />
  );
}
