import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";

export default function MeterReadingsPage() {
  return (
    <PlaceholderPage
      title="Meter Readings"
      description="Manual readings come first. OCR confirmation will be added later."
      items={["Room", "Reading date", "Previous reading", "Current reading", "Status"]}
    />
  );
}
