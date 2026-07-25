# Tenant Assignment Backend Flow

## Core Idea

A room should not store one `tenant_id` directly because one room can have multiple tenants
and tenant history matters.

The backend uses three tables for this:

```text
persons
  -> stores tenant personal/contact/identity details

tenancies
  -> stores one room occupancy period
  -> room_id, start_date, end_date, agreed_rent, deposit, status

tenancy_occupants
  -> joins people to a tenancy
  -> supports multiple tenants in one room
  -> role can be primary or occupant
```

## Personal Details

`persons` now supports:

```text
full_name
phone
email
emergency_contact_name
emergency_contact_phone
aadhaar_number
photo_url
aadhaar_card_image_url
active
```

For now, `photo_url` and `aadhaar_card_image_url` store file paths or URLs, not the image
binary itself. Later we can add upload APIs that save files and return these URLs.

## Assignment Flow

Create tenant/person first:

```text
POST /api/v1/people
```

Create room tenancy:

```text
POST /api/v1/tenancies
```

Add more tenants to the same room tenancy:

```text
POST /api/v1/tenancies/{tenancy_id}/occupants
```

Mark one tenant as primary:

```text
PATCH /api/v1/tenancies/{tenancy_id}/occupants/{person_id}
```

Get current room assignment:

```text
GET /api/v1/rooms/{room_id}/active-tenancy
```

End tenancy when tenants move out:

```text
POST /api/v1/tenancies/{tenancy_id}/end
```
