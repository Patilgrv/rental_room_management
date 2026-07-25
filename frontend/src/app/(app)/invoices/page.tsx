import { PlaceholderPage } from "@/features/placeholder/PlaceholderPage";

export default function InvoicesPage() {
  return (
    <PlaceholderPage
      title="Invoices"
      description="Invoice preview exists in the backend. Issuing and PDF generation come next."
      items={["Billing month", "Invoice number", "Tenant", "Total", "Payment status"]}
    />
  );
}
