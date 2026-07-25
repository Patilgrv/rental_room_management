# People Page Management Plan

## Purpose

The People page manages tenant/person profiles. It is not the main assignment screen.

```text
People page
  -> who the person is
  -> contact and identity details
  -> current room/role visibility
  -> assignment history preview
```

```text
Tenancies page
  -> link people to rooms
  -> create active room tenancy
  -> add occupants
  -> mark primary tenant
```

## Table Columns

Recommended People table:

```text
Name
Contact number
Email
Emergency contact
Aadhaar
Current room
Role
Status
Actions
```

## Data Sources

Basic profile:

```text
GET /api/v1/people?active_only=false
```

Current room and role:

```text
GET /api/v1/tenancies?active_only=true
GET /api/v1/rooms?active_only=false
```

Frontend join:

```text
person.id
  -> tenancy.occupants[].person_id
  -> tenancy.room_id
  -> room.room_number
```

## View Modal

The People page detail view should show:

```text
Basic details
Emergency contact
Document references
Current assignment
Assignment history
```

For Aadhaar, show masked display in the table:

```text
****9012
```

Full value can be shown only inside a detail view later if needed.
