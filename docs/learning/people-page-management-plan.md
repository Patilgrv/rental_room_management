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

## Implemented Frontend Flow

The People page now loads:

```text
personService.listPeople(false)
roomService.listRooms(false)
tenancyService.listTenancies(true)
```

Then it builds a current-assignment lookup:

```text
active tenancies
  -> occupants with left_date = null
  -> map occupant.person_id to room + role + tenancy
```

This keeps the backend simple for now and makes the join visible while learning.

## Supported Actions

The UI supports:

```text
Add person
View person
Edit person
Deactivate/reactivate person
```

Deactivate is a soft status update:

```text
PATCH /api/v1/people/{person_id}
{ "active": false }
```

Reactivate uses the same endpoint:

```text
PATCH /api/v1/people/{person_id}
{ "active": true }
```

## Backend Service Boundary

The frontend People service wraps the backend People API:

```text
GET /api/v1/people
GET /api/v1/people/{person_id}
POST /api/v1/people
PATCH /api/v1/people/{person_id}
```

The People page does not assign tenants to rooms. That remains the responsibility of the
Tenancies page.

## Confirmation Dialogs

Status changes should use an application modal, not `window.confirm`.

```text
Deactivate button
  -> open confirm modal
  -> user confirms
  -> PATCH /api/v1/people/{person_id}
  -> toast result
```

This keeps the UI consistent and gives us control over wording, loading state, and styling.

## Cloudinary Image Storage Plan

The database should store Cloudinary URLs and public IDs, not raw image bytes.

Backend configuration comes from `.env`:

```text
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_PEOPLE_FOLDER=rental-room-manager/people
```

The `persons` table stores:

```text
photo_url
photo_public_id
aadhaar_card_image_url
aadhaar_card_image_public_id
```

Upload endpoint flow:

```text
POST /api/v1/people/{person_id}/photo
  -> receive UploadFile
  -> validate image content type
  -> upload image to Cloudinary
  -> update persons.photo_url and persons.photo_public_id
  -> return PersonResponse
```

Same pattern for Aadhaar:

```text
POST /api/v1/people/{person_id}/aadhaar-card
```

The frontend sends files to the backend with `multipart/form-data`:

```text
Admin selects file
  -> frontend calls personService.uploadPhoto or uploadAadhaarCard
  -> backend uploads to Cloudinary using server-side secrets
  -> frontend reloads people
  -> view modal renders <img src={photo_url}>
```

Cloudinary credentials must never be exposed in the Next.js client.
