from __future__ import annotations

from enum import Enum


class DataClass(str, Enum):
    PUBLIC = "PUBLIC"
    SYNTHETIC = "SYNTHETIC"
    INTERNAL = "INTERNAL"
    CONFIDENTIAL = "CONFIDENTIAL"
    PERSONAL_DATA = "PERSONAL_DATA"
    SENSITIVE_PERSONAL_DATA = "SENSITIVE_PERSONAL_DATA"
    RESTRICTED = "RESTRICTED"


_FIELD_MAP: dict[str, DataClass] = {
    "regulation_text": DataClass.PUBLIC,
    "synthetic_employee_id": DataClass.SYNTHETIC,
    "fictional_role": DataClass.SYNTHETIC,
    "company_policy": DataClass.CONFIDENTIAL,
    "employee_name": DataClass.PERSONAL_DATA,
    "email": DataClass.PERSONAL_DATA,
    "medical_accommodation": DataClass.SENSITIVE_PERSONAL_DATA,
    "bank_account": DataClass.RESTRICTED,
    "oauth_token": DataClass.RESTRICTED,
    "password": DataClass.RESTRICTED,
    "ssn": DataClass.RESTRICTED,
    "sin": DataClass.RESTRICTED,
}


def classify_field(field_name: str) -> DataClass:
    return _FIELD_MAP.get(field_name, DataClass.CONFIDENTIAL)


def filter_fields(
    payload: dict,
    *,
    allowed_classes: set[str],
    denied_classes: set[str],
) -> tuple[dict, list[str]]:
    kept: dict = {}
    denied: list[str] = []
    for key, value in payload.items():
        dc = classify_field(key).value
        if dc in denied_classes or dc not in allowed_classes:
            denied.append(key)
            continue
        kept[key] = value
    return kept, denied
