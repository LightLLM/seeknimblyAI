"""Jurisdiction × topic coverage registry.

A jurisdiction is never marked fully supported merely because one document
was discovered. Phase A: almost everything is NOT_STARTED / SOURCE_DISCOVERED.
"""

from __future__ import annotations

from enum import Enum
from dataclasses import dataclass


class CoverageState(str, Enum):
    NOT_STARTED = "NOT_STARTED"
    SOURCE_DISCOVERED = "SOURCE_DISCOVERED"
    SOURCE_INGESTED = "SOURCE_INGESTED"
    UNDER_REVIEW = "UNDER_REVIEW"
    PARTIALLY_VALIDATED = "PARTIALLY_VALIDATED"
    VALIDATED = "VALIDATED"
    STALE = "STALE"
    SUSPENDED = "SUSPENDED"


TOPICS = [
    "MINIMUM_WAGE",
    "OVERTIME",
    "VACATION",
    "STATUTORY_HOLIDAYS",
    "HOURS_OF_WORK",
    "REST_PERIODS",
    "LEAVES",
    "TERMINATION",
    "EMPLOYER_REGISTRATION",
    "PAYROLL_DEDUCTIONS",
    "WORKPLACE_SAFETY",
    "HUMAN_RIGHTS",
    "BENEFITS",
    "RECORDKEEPING",
    "EMPLOYMENT_CLASSIFICATION",
]


@dataclass
class CoverageCell:
    jurisdiction: str
    topic: str
    state: CoverageState
    notes: str = ""


# Explicit Phase A starter cells for BC vertical slice (honest status).
PHASE_A_COVERAGE: list[CoverageCell] = [
    CoverageCell("CA-BC", "OVERTIME", CoverageState.SOURCE_DISCOVERED, "Source portals discovered; no ACTIVE reviewed rules yet."),
    CoverageCell("CA-BC", "VACATION", CoverageState.SOURCE_DISCOVERED, "Source portals discovered; no ACTIVE reviewed rules yet."),
    CoverageCell("CA-BC", "MINIMUM_WAGE", CoverageState.SOURCE_DISCOVERED, "Source portals discovered; no ACTIVE reviewed rules yet."),
    CoverageCell("CA-BC", "HOURS_OF_WORK", CoverageState.SOURCE_DISCOVERED, "Source portals discovered; no ACTIVE reviewed rules yet."),
    CoverageCell("CA-BC", "STATUTORY_HOLIDAYS", CoverageState.NOT_STARTED),
]


def coverage_for(jurisdiction: str) -> list[CoverageCell]:
    known = [c for c in PHASE_A_COVERAGE if c.jurisdiction == jurisdiction]
    present_topics = {c.topic for c in known}
    for topic in TOPICS:
        if topic not in present_topics:
            known.append(CoverageCell(jurisdiction, topic, CoverageState.NOT_STARTED))
    return known
