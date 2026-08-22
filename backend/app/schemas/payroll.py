from pydantic import BaseModel, ConfigDict
from decimal import Decimal
from datetime import datetime


class PayrollUpdate(BaseModel):
    basic_salary: Decimal
    allowances: Decimal
    deductions: Decimal


class PayrollResponse(BaseModel):
    id: int
    employee_id: int
    basic_salary: Decimal
    allowances: Decimal
    deductions: Decimal
    net_salary: Decimal
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
