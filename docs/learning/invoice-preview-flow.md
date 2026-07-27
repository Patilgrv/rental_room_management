# Invoice Preview Flow

## Current Scope

The app supports invoice preview and final invoice issuing.

```text
select room
  -> find active tenancy
  -> select confirmed meter reading
  -> select billing month
  -> add other charges / credits
  -> preview invoice
```

API:

```text
GET /api/v1/invoices
GET /api/v1/invoices/{invoice_id}
POST /api/v1/invoices/preview
POST /api/v1/invoices
```

## Required Inputs

```text
tenancy_id
billing_month
meter_reading_id
other_charges
credits
notes
```

`billing_month` must be the first day of the month:

```text
2026-07-01
```

The UI uses a month picker and sends `YYYY-MM-01`.

## Calculation

```text
units_consumed = current_reading - previous_reading
electricity_amount = units_consumed * electricity_rate

total_amount =
  rent_amount
  + electricity_amount
  + previous_balance
  + other_charges
  - credits
```

Value sources:

```text
rent_amount
  -> tenancy.agreed_rent

electricity_rate
  -> tenancy.electricity_rate_override
  -> otherwise room.electricity_rate

due_date
  -> billing_month + room.due_day
```

## Confirmed Readings Only

Only confirmed meter readings can be used for invoice preview.

```text
manual readings -> confirmed
image OCR readings -> draft
```

Draft OCR readings need a future confirmation step before they can be used in invoices.

## Final Invoice Generation

After reviewing the preview, the UI can issue the final invoice:

```text
POST /api/v1/invoices
```

That endpoint persists an invoice snapshot:

```text
invoice_number
room_id
tenancy_id
meter_reading_id
billing_month
rent_amount
electricity_units
electricity_rate
electricity_amount
other_charges
credits
total_amount
due_date
status
issued_at
```

Once saved, future edits to room rent or electricity rate should not change the issued invoice.

The backend also blocks duplicate invoices for the same tenancy and billing month.

## Viewing Generated Invoices

The invoice page loads saved invoices from the database on refresh:

```text
GET /api/v1/invoices
```

Optional filters:

```text
room_id
billing_month
status
```

The UI displays generated invoices in a table and uses:

```text
GET /api/v1/invoices/{invoice_id}
```

to show the stored invoice snapshot. This view uses saved invoice values, not recalculated room or tenancy values.
