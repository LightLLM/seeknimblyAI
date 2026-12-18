"""Hierarchical jurisdiction registry.

Existence in the registry does NOT mean rules are validated.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Jurisdiction:
    code: str
    name: str
    country: str
    parent_code: str | None = None
    kind: str = "province_or_state"  # federation | province_or_state | territory | district | municipal


CANADA: list[Jurisdiction] = [
    Jurisdiction("CA-FED", "Canada (Federal)", "CA", None, "federation"),
    Jurisdiction("CA-BC", "British Columbia", "CA", "CA-FED"),
    Jurisdiction("CA-AB", "Alberta", "CA", "CA-FED"),
    Jurisdiction("CA-SK", "Saskatchewan", "CA", "CA-FED"),
    Jurisdiction("CA-MB", "Manitoba", "CA", "CA-FED"),
    Jurisdiction("CA-ON", "Ontario", "CA", "CA-FED"),
    Jurisdiction("CA-QC", "Quebec", "CA", "CA-FED"),
    Jurisdiction("CA-NB", "New Brunswick", "CA", "CA-FED"),
    Jurisdiction("CA-NS", "Nova Scotia", "CA", "CA-FED"),
    Jurisdiction("CA-PE", "Prince Edward Island", "CA", "CA-FED"),
    Jurisdiction("CA-NL", "Newfoundland and Labrador", "CA", "CA-FED"),
    Jurisdiction("CA-YT", "Yukon", "CA", "CA-FED", "territory"),
    Jurisdiction("CA-NT", "Northwest Territories", "CA", "CA-FED", "territory"),
    Jurisdiction("CA-NU", "Nunavut", "CA", "CA-FED", "territory"),
]

_US_STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California",
    "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "FL": "Florida", "GA": "Georgia",
    "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa",
    "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland",
    "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri",
    "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey",
    "NM": "New Mexico", "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio",
    "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina",
    "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
    "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
}

UNITED_STATES: list[Jurisdiction] = [
    Jurisdiction("US-FED", "United States (Federal)", "US", None, "federation"),
    Jurisdiction("US-DC", "District of Columbia", "US", "US-FED", "district"),
    *[
        Jurisdiction(f"US-{code}", name, "US", "US-FED")
        for code, name in _US_STATES.items()
    ],
]


def all_jurisdictions() -> list[Jurisdiction]:
    return [*CANADA, *UNITED_STATES]


def get_jurisdiction(code: str) -> Jurisdiction | None:
    code = code.upper()
    return next((j for j in all_jurisdictions() if j.code == code), None)
