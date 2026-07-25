export const dashboardStats = [
  { label: "Active rooms", value: "3", detail: "All configured" },
  { label: "Active tenancies", value: "2", detail: "One room vacant" },
  { label: "Pending invoices", value: "1", detail: "July billing" },
  { label: "Outstanding", value: "Rs 2,750", detail: "Mock balance" },
];

export const workflowSteps = [
  {
    title: "Enter reading",
    status: "Ready",
    description: "Capture the current meter reading for occupied rooms.",
  },
  {
    title: "Preview invoice",
    status: "Backend ready",
    description: "Review units, rent, electricity charges, credits, and total.",
  },
  {
    title: "Issue invoice",
    status: "Next backend slice",
    description: "Create immutable invoice snapshots with invoice numbers.",
  },
];

export const roomStatuses = [
  {
    room: "Room 1",
    tenant: "Amit Sharma",
    rent: "Rs 5,000",
    lastReading: "125.000",
    nextDueDate: "05 Aug 2026",
    status: "Ready",
  },
  {
    room: "Room 2",
    tenant: "Neha Patil",
    rent: "Rs 5,500",
    lastReading: "88.500",
    nextDueDate: "05 Aug 2026",
    status: "Needs reading",
  },
  {
    room: "Room 3",
    tenant: "Vacant",
    rent: "Rs 5,000",
    lastReading: "-",
    nextDueDate: "-",
    status: "Vacant",
  },
];
