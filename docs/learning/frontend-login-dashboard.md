# Frontend Login And Dashboard Shell

This branch adds a static frontend structure before wiring API calls.

## Route Structure

```text
src/app/
  page.tsx
  (auth)/
    login/page.tsx
  (app)/
    layout.tsx
    dashboard/page.tsx
    rooms/page.tsx
    people/page.tsx
    tenancies/page.tsx
    meter-readings/page.tsx
    invoices/page.tsx
    settings/page.tsx
```

Parentheses in `(auth)` and `(app)` are Next.js route groups. They organize files without adding
extra URL segments, so `(app)/dashboard/page.tsx` becomes `/dashboard`.

## Component Structure

```text
src/components/layout/
  AppShell.tsx
  SidebarNav.tsx

src/features/dashboard/
  components/
    BillingWorkflow.tsx
    DashboardStats.tsx
    RoomStatusTable.tsx
  data/
    mockDashboard.ts

src/features/placeholder/
  PlaceholderPage.tsx
```

The app shell owns navigation and page chrome. Dashboard components own only dashboard display.
Mock data is kept separate so it can later be replaced by API calls without rewriting the UI.

## Current Behavior

- `/login` shows a static owner login form.
- The sign-in button routes to `/dashboard`; it does not authenticate yet.
- `/dashboard` shows mocked stats, billing workflow, and room status.
- Sidebar menu items route to placeholder pages.

## Next Learning Step

Wire the login form to `POST /api/v1/auth/login`, then decide where to store the token for the
prototype before moving to secure cookie-based auth.
