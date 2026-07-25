from datetime import date
from decimal import Decimal

import pytest

from app.domain.invoice_calculator import InvoiceCalculationInput, InvoiceCalculator


def test_invoice_calculator_uses_decimal_arithmetic_and_rounding() -> None:
    calculator = InvoiceCalculator()

    result = calculator.calculate(
        InvoiceCalculationInput(
            billing_month=date(2026, 7, 1),
            previous_reading=Decimal("100.000"),
            current_reading=Decimal("132.555"),
            electricity_rate=Decimal("10.50"),
            rent_amount=Decimal("5000.00"),
            previous_balance=Decimal("250.00"),
            other_charges=Decimal("100.00"),
            credits=Decimal("50.00"),
            due_day=5,
        )
    )

    assert result.units_consumed == Decimal("32.555")
    assert result.electricity_amount == Decimal("341.83")
    assert result.total_amount == Decimal("5641.83")
    assert result.due_date == date(2026, 7, 5)


def test_invoice_calculator_rejects_reading_below_previous() -> None:
    calculator = InvoiceCalculator()

    with pytest.raises(ValueError):
        calculator.calculate(
            InvoiceCalculationInput(
                billing_month=date(2026, 7, 1),
                previous_reading=Decimal("100.000"),
                current_reading=Decimal("99.999"),
                electricity_rate=Decimal("10.00"),
                rent_amount=Decimal("5000.00"),
            )
        )
