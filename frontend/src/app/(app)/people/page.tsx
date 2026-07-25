import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";

export default function PeoplePage() {
  return (
    <PlaceholderPage
      title="People"
      description="Tenant and occupant profiles will be managed here."
      items={["Full name", "Phone", "Email", "Profile status", "Linked tenancies"]}
    />
  );
}
