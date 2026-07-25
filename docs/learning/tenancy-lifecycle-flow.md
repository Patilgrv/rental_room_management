# Tenancy Lifecycle Flow

## Purpose

After a tenant is assigned to a room, the owner needs controls for the normal lifecycle:

```text
view tenancy
add occupant
make occupant primary
mark occupant left
end tenancy
```

## Current Backend APIs

The frontend uses existing tenancy endpoints:

```text
POST /api/v1/tenancies/{tenancy_id}/occupants
PATCH /api/v1/tenancies/{tenancy_id}/occupants/{person_id}
POST /api/v1/tenancies/{tenancy_id}/end
```

## UI Behavior

The Tenancies page table now has actions:

```text
View
Add occupant
End
```

Inside View, each active occupant can be:

```text
Make primary
Mark left
```

## Backend Consistency

Ending a tenancy now also sets `left_date` on active occupants:

```text
tenancy.end_date = selected end date
tenancy.status = ended
occupant.left_date = selected end date when left_date is empty
```

This keeps history consistent and makes the room available for a future tenancy.
