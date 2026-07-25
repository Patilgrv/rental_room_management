from calendar import monthrange
from dataclasses import dataclass, field
from datetime import date
from decimal import ROUND_HALF_UP, Decimal

MONEY_QUANT = Decimal("0.01")
READING_QUANT = Decimal("0.001")


@dataclass(frozen=True)
class InvoiceCalculationInput:
    billing_month: date
    previous_reading: Decimal
    current_reading: Decimal
    electricity_rate: Decimal
    rent_amount: Decimal
    previous_balance: Decimal = Decimal("0.00")
    other_charges: Decimal = Decimal("0.00")
    credits: Decimal = Decimal("0.00")
    due_day: int = 5


@dataclass(frozen=True)
class InvoiceCalculationResult:
    previous_reading: Decimal
    current_reading: Decimal
    units_consumed: Decimal
    electricity_rate: Decimal
    electricity_amount: Decimal
    rent_amount: Decimal
    previous_balance: Decimal
    other_charges: Decimal
    credits: Decimal
    total_amount: Decimal
    due_date: date
    warnings: list[str] = field(default_factory=list)


class InvoiceCalculator:
    def calculate(self, payload: InvoiceCalculationInput) -> InvoiceCalculationResult:
        warnings: list[str] = []

        previous_reading = payload.previous_reading.quantize(READING_QUANT)
        current_reading = payload.current_reading.quantize(READING_QUANT)
        if current_reading < previous_reading:
            raise ValueError("Current reading cannot be below previous reading")

        units_consumed = (current_reading - previous_reading).quantize(READING_QUANT)
        electricity_rate = self._money(payload.electricity_rate)
        electricity_amount = self._money(units_consumed * electricity_rate)
        rent_amount = self._money(payload.rent_amount)
        previous_balance = self._money(payload.previous_balance)
        other_charges = self._money(payload.other_charges)
        credits = self._money(payload.credits)

        total_amount = self._money(
            rent_amount + electricity_amount + previous_balance + other_charges - credits
        )
        if total_amount < Decimal("0.00"):
            warnings.append("Credits exceed current charges; total is negative.")

        return InvoiceCalculationResult(
            previous_reading=previous_reading,
            current_reading=current_reading,
            units_consumed=units_consumed,
            electricity_rate=electricity_rate,
            electricity_amount=electricity_amount,
            rent_amount=rent_amount,
            previous_balance=previous_balance,
            other_charges=other_charges,
            credits=credits,
            total_amount=total_amount,
            due_date=self._due_date(payload.billing_month, payload.due_day),
            warnings=warnings,
        )

    def _due_date(self, billing_month: date, due_day: int) -> date:
        last_day = monthrange(billing_month.year, billing_month.month)[1]
        return date(billing_month.year, billing_month.month, min(due_day, last_day))

    def _money(self, value: Decimal) -> Decimal:
        return value.quantize(MONEY_QUANT, rounding=ROUND_HALF_UP)
