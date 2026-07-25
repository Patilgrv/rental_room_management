import re
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation

import pytesseract
from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError
from pytesseract import TesseractNotFoundError

from app.core.config import Settings


@dataclass(frozen=True)
class OcrMeterReadingResult:
    raw_text: str
    reading: Decimal | None
    confidence: Decimal | None


class MeterOcrService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def extract_reading(self, file: UploadFile) -> OcrMeterReadingResult:
        if self.settings.tesseract_cmd:
            pytesseract.pytesseract.tesseract_cmd = self.settings.tesseract_cmd

        try:
            file.file.seek(0)
            image = Image.open(file.file)
            raw_text = pytesseract.image_to_string(image)
            reading = extract_largest_decimal(raw_text)
            confidence = Decimal("75.00") if reading is not None else None
            return OcrMeterReadingResult(raw_text=raw_text, reading=reading, confidence=confidence)
        except TesseractNotFoundError as error:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Tesseract OCR is not installed or TESSERACT_CMD is not configured",
            ) from error
        except UnidentifiedImageError as error:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unable to read image file",
            ) from error
        finally:
            file.file.seek(0)


def extract_largest_decimal(text: str) -> Decimal | None:
    values: list[Decimal] = []

    for match in re.findall(r"\d+(?:[.,]\d+)?", text):
        normalized = match.replace(",", ".")
        try:
            values.append(Decimal(normalized))
        except InvalidOperation:
            continue

    if not values:
        return None

    return max(values)
