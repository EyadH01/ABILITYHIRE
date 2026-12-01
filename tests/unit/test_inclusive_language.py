import re
from pathlib import Path

import pytest

REPOSITORY = Path(__file__).parents[2]
GLOSSARY = REPOSITORY / "docs" / "inclusive-language.md"
FORMAL_TERM = "الأشخاص ذوو الإعاقة (ذوو الهمم)"
FORMAL_PAGES = {REPOSITORY / "website" / "templates" / "about.html"}
NEVER_USE = {
    "ar": [
        r"معاق",
        r"عاجز",
        r"(?<!\w)(?:ال)?مقعد(?!\w)",
        r"(?<!\w)(?:ال)?[أا]عمى",
        r"[أا]صم و[أا]بكم",
        r"[يت]عاني من|يعانون من",
        r"ضحية|ضحايا",
        r"حال(?:ة|ات) خاصة",
        r"احتياجات (?:ال)?خاصة|الاحتياجات الخاصة",
        r"ذو[يو] ال[إا]عاق(?:ة|ات)(?! (?:البصرية|السمعية|الحركية))",
        r"(?:نوع|أنواع|وثيقة) ال[إا]عاق(?:ة|ات)",
    ],
    "en": [
        r"handicap",
        r"\bdisabled (?:people|persons?|users?|parking|toilets?|workers?|job ?seekers?)\b",
        r"\bthe disabled\b",
        r"crippl",
        r"confined to a wheelchair|wheelchair[- ]bound",
        r"\bsuffer(?:s|ed|ing)? from\b",
        r"\bspecial needs\b",
        r"differently[- ]abled",
        r"\bvictims?\b",
        r"\bdisability (?:type|document)s?\b",
        r"\btypes? of disability\b",
    ],
}
SCANNED = [
    path
    for pattern in ("website/templates/*.html", "website/static/js/*.js", "frontend/src/i18n/**/*.json", "frontend/src/content/**/*.md", "frontend/index.html",
                    "README.md", "CLAUDE.md", "docs/*.md", "website/assistant/**/*.md")
    for path in sorted(REPOSITORY.glob(pattern))
    if path != GLOSSARY
]


def found_terms(text):
    return [
        match.group(0)
        for patterns in NEVER_USE.values()
        for pattern in patterns
        for match in re.finditer(pattern, text, re.IGNORECASE)
    ]


@pytest.mark.parametrize("path", SCANNED, ids=lambda path: str(path.relative_to(REPOSITORY)))
def test_text_is_respectful(path):
    text = path.read_text(encoding="utf-8")
    if path in FORMAL_PAGES:
        text = text.replace(FORMAL_TERM, "", 1)
    assert found_terms(text) == []


def test_formal_pages_use_the_legal_term_once():
    for path in FORMAL_PAGES:
        assert path.read_text(encoding="utf-8").count(FORMAL_TERM) == 1


def test_scan_covers_both_languages_and_the_old_pages():
    names = {path.name for path in SCANNED}
    assert {"common.json", "map.json", "about.html", "accessibility_map_v2.html", "accessible_places_explorer.js"} <= names


@pytest.mark.parametrize("text", [
    "المعاقين", "شخص عاجز", "رجل مقعد", "الأعمى", "أصم وأبكم", "يعاني من مرض", "ضحية", "حالة خاصة",
    "ذوي الاحتياجات الخاصة", "ذوي الإعاقة", "ذوو الإعاقة", "نوع الإعاقة", "Handicapped", "disabled people",
    "The disabled", "crippled", "confined to a wheelchair", "suffers from", "special needs", "differently abled",
    "victim", "Disabled parking", "Disability Type",
])
def test_every_avoided_term_is_found(text):
    assert found_terms(text)


@pytest.mark.parametrize("text", [
    "ذوي الهمم", "ذوو الهمم", "من ذوي الإعاقة البصرية", "شخص أصم", "شخص كفيف", "مستخدم كرسي متحرك", "مقاعد الانتظار",
    "people with disabilities", "wheelchair user", "the button is disabled", "disability_type", "disabilityType",
    "accessible parking", "hidden disability",
])
def test_respectful_terms_are_allowed(text):
    assert found_terms(text) == []


def test_a_missing_job_field_is_named_respectfully(client, database):
    with client.session_transaction() as session:
        session.update(user_id=1, role="publisher")
    job = {"jobTitle": "a", "jobDescription": "b", "city": "c", "salary": "1", "status": "Open"}
    client.post("/postjobs", data=job)
    with client.session_transaction() as session:
        assert session["_flashes"] == [("danger", "Accessibility needs are required")]


@pytest.mark.parametrize(("missing", "message"), [("jobTitle", "Jobtitle is required"), ("city", "City is required")])
def test_other_missing_job_fields_keep_their_message(client, database, missing, message):
    with client.session_transaction() as session:
        session.update(user_id=1, role="publisher")
    job = {"jobTitle": "a", "jobDescription": "b", "city": "c", "salary": "1", "status": "Open", "disabilityType": "Other"}
    client.post("/postjobs", data={**job, missing: ""})
    with client.session_transaction() as session:
        assert session["_flashes"] == [("danger", message)]
