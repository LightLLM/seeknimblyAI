"""Allowlisted official source discovery seeds.

These are discovery seeds, NOT verified rules. Existence in this registry
does not mean documents have been ingested, reviewed, or activated.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from enum import Enum


class SourceStatus(str, Enum):
    DISCOVERED = "DISCOVERED"
    CANDIDATE = "CANDIDATE"
    APPROVED = "APPROVED"
    SUSPENDED = "SUSPENDED"
    REJECTED = "REJECTED"


class ReviewStatus(str, Enum):
    NOT_REVIEWED = "NOT_REVIEWED"
    PENDING_REVIEW = "PENDING_REVIEW"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


@dataclass(frozen=True)
class SourceSeed:
    source_id: str
    canonical_url: str
    publisher: str
    title: str
    jurisdiction: str
    authority_type: str
    document_type: str
    language: str = "en"
    source_status: SourceStatus = SourceStatus.DISCOVERED
    review_status: ReviewStatus = ReviewStatus.NOT_REVIEWED
    license_or_access_notes: str = "Verify robots.txt, terms, and republication rights before ingest."
    last_verified_at: datetime | None = None


# Discovery seeds only — not activated for authoritative answers until reviewed.
CANADA_SEEDS: list[SourceSeed] = [
    SourceSeed("CA-FED-LAWS", "https://laws-lois.justice.gc.ca/", "Department of Justice Canada", "Justice Laws Website", "CA-FED", "official_portal", "portal"),
    SourceSeed("CA-FED-CANADA", "https://www.canada.ca/", "Government of Canada", "Canada.ca", "CA-FED", "official_portal", "portal"),
    SourceSeed("CA-BC-LAWS", "https://www.bclaws.gov.bc.ca/", "Queen's Printer BC", "BC Laws", "CA-BC", "official_portal", "portal"),
    SourceSeed("CA-BC-GOV", "https://www2.gov.bc.ca/", "Government of British Columbia", "gov.bc.ca", "CA-BC", "official_portal", "portal"),
    SourceSeed("CA-BC-WORKSAFE", "https://www.worksafebc.com/", "WorkSafeBC", "WorkSafeBC", "CA-BC", "agency", "portal"),
    SourceSeed("CA-BC-OIPC", "https://www.oipc.bc.ca/", "OIPC BC", "Office of the Information & Privacy Commissioner", "CA-BC", "agency", "portal"),
    SourceSeed("CA-FED-PRIV", "https://www.priv.gc.ca/", "OPC", "Office of the Privacy Commissioner of Canada", "CA-FED", "agency", "portal"),
    SourceSeed("CA-ON-LAWS", "https://www.ontario.ca/laws", "Government of Ontario", "Ontario e-Laws", "CA-ON", "official_portal", "portal"),
    SourceSeed("CA-ON-GOV", "https://www.ontario.ca/", "Government of Ontario", "ontario.ca", "CA-ON", "official_portal", "portal"),
    SourceSeed("CA-AB-GOV", "https://www.alberta.ca/", "Government of Alberta", "alberta.ca", "CA-AB", "official_portal", "portal"),
    SourceSeed("CA-SK-GOV", "https://www.saskatchewan.ca/", "Government of Saskatchewan", "saskatchewan.ca", "CA-SK", "official_portal", "portal"),
    SourceSeed("CA-MB-GOV", "https://www.gov.mb.ca/", "Government of Manitoba", "gov.mb.ca", "CA-MB", "official_portal", "portal"),
    SourceSeed("CA-QC-LEGIS", "https://www.legisquebec.gouv.qc.ca/", "Éditeur officiel du Québec", "LégisQuébec", "CA-QC", "official_portal", "portal"),
    SourceSeed("CA-QC-CNESST", "https://www.cnesst.gouv.qc.ca/", "CNESST", "CNESST", "CA-QC", "agency", "portal"),
    SourceSeed("CA-NB-GOV", "https://www2.gnb.ca/", "Government of New Brunswick", "gnb.ca", "CA-NB", "official_portal", "portal"),
    SourceSeed("CA-NS-GOV", "https://novascotia.ca/", "Government of Nova Scotia", "novascotia.ca", "CA-NS", "official_portal", "portal"),
    SourceSeed("CA-PE-GOV", "https://www.princeedwardisland.ca/", "Government of PEI", "princeedwardisland.ca", "CA-PE", "official_portal", "portal"),
    SourceSeed("CA-NL-GOV", "https://www.gov.nl.ca/", "Government of Newfoundland and Labrador", "gov.nl.ca", "CA-NL", "official_portal", "portal"),
    SourceSeed("CA-YT-GOV", "https://yukon.ca/", "Government of Yukon", "yukon.ca", "CA-YT", "official_portal", "portal"),
    SourceSeed("CA-NT-GOV", "https://www.gov.nt.ca/", "Government of Northwest Territories", "gov.nt.ca", "CA-NT", "official_portal", "portal"),
    SourceSeed("CA-NU-GOV", "https://www.gov.nu.ca/", "Government of Nunavut", "gov.nu.ca", "CA-NU", "official_portal", "portal"),
]

US_SEEDS: list[SourceSeed] = [
    SourceSeed("US-FED-GOVINFO", "https://www.govinfo.gov/", "GPO", "GovInfo", "US-FED", "official_portal", "portal"),
    SourceSeed("US-FED-USCODE", "https://uscode.house.gov/", "U.S. House", "United States Code", "US-FED", "statute_portal", "portal"),
    SourceSeed("US-FED-ECFR", "https://www.ecfr.gov/", "NARA", "eCFR", "US-FED", "regulation_portal", "portal"),
    SourceSeed("US-FED-FR", "https://www.federalregister.gov/", "NARA", "Federal Register", "US-FED", "official_portal", "portal"),
    SourceSeed("US-FED-DOL", "https://www.dol.gov/", "U.S. Department of Labor", "DOL", "US-FED", "agency", "portal"),
    SourceSeed("US-FED-IRS", "https://www.irs.gov/", "IRS", "Internal Revenue Service", "US-FED", "agency", "portal"),
    SourceSeed("US-FED-EEOC", "https://www.eeoc.gov/", "EEOC", "Equal Employment Opportunity Commission", "US-FED", "agency", "portal"),
    SourceSeed("US-FED-OSHA", "https://www.osha.gov/", "OSHA", "Occupational Safety and Health Administration", "US-FED", "agency", "portal"),
    SourceSeed("US-FED-NLRB", "https://www.nlrb.gov/", "NLRB", "National Labor Relations Board", "US-FED", "agency", "portal"),
    SourceSeed("US-FED-USCIS", "https://www.uscis.gov/", "USCIS", "U.S. Citizenship and Immigration Services", "US-FED", "agency", "portal"),
    SourceSeed("US-FED-HHS", "https://www.hhs.gov/", "HHS", "Department of Health and Human Services", "US-FED", "agency", "portal"),
    SourceSeed("US-CA-DIR", "https://www.dir.ca.gov/", "California DIR", "Department of Industrial Relations", "US-CA", "agency", "portal"),
    SourceSeed("US-CA-LEGINFO", "https://leginfo.legislature.ca.gov/", "California Legislature", "California Legislative Information", "US-CA", "statute_portal", "portal"),
    SourceSeed("US-WA-LNI", "https://www.lni.wa.gov/", "Washington L&I", "Department of Labor & Industries", "US-WA", "agency", "portal"),
    SourceSeed("US-OR-BOLI", "https://www.boli.oregon.gov/", "Oregon BOLI", "Bureau of Labor and Industries", "US-OR", "agency", "portal"),
    SourceSeed("US-TX-TWC", "https://www.twc.texas.gov/", "Texas Workforce Commission", "TWC", "US-TX", "agency", "portal"),
    SourceSeed("US-NY-LABOR", "https://www.labor.ny.gov/", "New York DOL", "Department of Labor", "US-NY", "agency", "portal"),
    SourceSeed("US-MA-GOV", "https://www.mass.gov/", "Commonwealth of Massachusetts", "mass.gov", "US-MA", "official_portal", "portal"),
    SourceSeed("US-IL-GOV", "https://www.illinois.gov/", "State of Illinois", "illinois.gov", "US-IL", "official_portal", "portal"),
]


def all_seeds() -> list[SourceSeed]:
    return [*CANADA_SEEDS, *US_SEEDS]


def allowlist_hosts() -> set[str]:
    hosts: set[str] = set()
    for seed in all_seeds():
        host = seed.canonical_url.removeprefix("https://").removeprefix("http://").split("/")[0]
        hosts.add(host.lower())
    return hosts


def registry_snapshot() -> dict:
    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "note": "Discovery seeds only. Not verified for authoritative sandbox answers.",
        "count": len(all_seeds()),
        "sources": [seed.__dict__ | {"source_status": seed.source_status.value, "review_status": seed.review_status.value} for seed in all_seeds()],
    }
