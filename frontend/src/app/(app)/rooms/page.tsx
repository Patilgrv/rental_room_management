import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";

export default function RoomsPage() {
  return (
    <PlaceholderPage
      title="Rooms"
      description="Room list and billing configuration will use the backend rooms API."
      items={["Room number", "Default rent", "Electricity rate", "Billing day", "Due day"]}
    />
  );
}
