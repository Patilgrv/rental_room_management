export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    me: "/auth/me",
  },
  dashboard: {
    summary: "/dashboard/summary",
    upcomingBilling: "/dashboard/upcoming-billing",
    outstanding: "/dashboard/outstanding",
  },
  rooms: {
    base: "/rooms",
    detail: (roomId: string) => `/rooms/${roomId}`,
    activeTenancy: (roomId: string) => `/rooms/${roomId}/active-tenancy`,
    billingContext: (roomId: string) => `/rooms/${roomId}/billing-context`,
  },
  properties: {
    base: "/properties",
  },
  people: {
    base: "/people",
    detail: (personId: string) => `/people/${personId}`,
    photo: (personId: string) => `/people/${personId}/photo`,
    aadhaarCard: (personId: string) => `/people/${personId}/aadhaar-card`,
  },
  tenancies: {
    base: "/tenancies",
    detail: (tenancyId: string) => `/tenancies/${tenancyId}`,
    end: (tenancyId: string) => `/tenancies/${tenancyId}/end`,
    occupants: (tenancyId: string) => `/tenancies/${tenancyId}/occupants`,
    occupant: (tenancyId: string, personId: string) =>
      `/tenancies/${tenancyId}/occupants/${personId}`,
  },
  meterReadings: {
    manual: "/meter-readings/manual",
    image: "/meter-readings/image",
    detail: (readingId: string) => `/meter-readings/${readingId}`,
    byRoom: (roomId: string) => `/meter-readings/rooms/${roomId}`,
  },
  invoices: {
    base: "/invoices",
    preview: "/invoices/preview",
  },
} as const;
