import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";

export default function SettingsPage() {
  return (
    <PlaceholderPage
      title="Settings"
      description="Property defaults, owner profile, and billing preferences will be configured here."
      items={["Property", "Timezone", "Default rent", "Default electricity rate", "Backup reminder"]}
    />
  );
}
