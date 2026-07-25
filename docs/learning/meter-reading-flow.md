# Meter Reading Flow

## Rule

Meter readings are room based.

```text
room
  -> active tenancy
  -> meter readings
```

The reading record still stores `tenancy_id` so billing can know who occupied the room when the
reading was captured.

## Manual Flow

```text
select room
select reading date
enter current reading
backend finds previous confirmed reading for the room
backend saves confirmed reading
```

API:

```text
POST /api/v1/meter-readings/manual
```

## Image OCR Flow

```text
select room
select reading date
upload meter image
backend runs OCR
backend uploads image to Cloudinary
backend saves draft reading with ocr_reading
admin reviews before billing
```

API:

```text
POST /api/v1/meter-readings/image
```

The image endpoint uses `multipart/form-data`:

```text
room_id
tenancy_id
reading_date
file
```

## OCR Dependency

Python packages:

```text
pillow
pytesseract
```

The system also needs the Tesseract executable installed.

On Windows, set this in `.env` if Tesseract is not on PATH:

```text
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe
```

If Tesseract is missing, the backend returns a clear configuration error.

## Current UI

The Meter Readings page supports:

```text
Manual mode
Image OCR mode
room selection
active tenant display
previous reading display
units calculation for manual entry
reading history table
```
