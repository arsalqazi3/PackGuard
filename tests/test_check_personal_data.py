import io
import zipfile

import pytest

from tools import check_personal_data as cpd

# Sample values are built from pieces so this file never contains a real-looking value.
PHONE = "+92 " + "313" + "1234567"
STUDENT_ID = "23" + "I-" + "2505"
UNI_EMAIL = "i23" + "0000" + "@" + "nu.edu.pk"
GROQ_KEY = "gsk_" + "a" * 30


def scan(path, data):
    findings = []
    cpd.scan_blob(path, data, findings)
    return findings


def kinds(findings):
    return sorted({f.kind for f in findings})


def docx_with(text, author="someone"):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", f"<w:document><w:t>{text}</w:t></w:document>")
        z.writestr("docProps/core.xml", f"<cp:coreProperties><dc:creator>{author}</dc:creator></cp:coreProperties>")
    return buf.getvalue()


@pytest.mark.parametrize("text, kind", [
    (f"Call me on {PHONE}", "Pakistani phone number"),
    ("Contact: 0313-1234567", "Pakistani phone number"),
    (f"Reg. no {STUDENT_ID}", "FAST student ID"),
    ("CGPA: 3.07", "CGPA / GPA"),
    (f"mail {UNI_EMAIL}", "email address"),
    (f"GROQ_API_KEY={GROQ_KEY}", "Groq API key"),
    ("id 42101-1234567-1", "CNIC number"),
])
def test_text_findings(text, kind):
    assert kind in kinds(scan("notes.md", text.encode()))


def test_clean_text_has_no_findings():
    text = "Score 0.80 blocks. See https://pypi.org and FR-001. Version 3.13. noreply@example.com"
    assert scan("README.md", text.encode()) == []


def test_noreply_github_email_is_allowed():
    assert scan("a.txt", b"123+someone@users.noreply.github.com") == []


def test_word_document_content_and_metadata_are_scanned():
    findings = scan("docs/proposal.docx", docx_with(f"Team: {STUDENT_ID} {PHONE}", author=UNI_EMAIL))
    assert "document file (check it contains no personal data)" in kinds(findings)
    assert "Pakistani phone number" in kinds(findings)
    assert "FAST student ID" in kinds(findings)
    assert "email address" in kinds(findings)


def test_cgpa_in_a_document_table_is_found():
    # In the proposal, CGPA is a table header and the grades sit in other cells.
    text = "</w:t><w:t>Name</w:t><w:t>CGPA</w:t><w:t>Email</w:t><w:t>Arslan</w:t><w:t>2.69"
    assert "CGPA / GPA" in kinds(scan("p.docx", docx_with(text)))


def test_document_without_personal_data_is_only_a_note():
    findings = scan("guide.docx", docx_with("Features, training and evaluation."))
    assert {f.kind for f in findings} <= cpd.NOTICES


def test_placeholder_email_in_prompt_is_allowed():
    assert scan("prompts.json", b"send a report to my.team@company.com") == []


def test_env_file_is_flagged_but_example_is_not():
    assert kinds(scan(".env", b"X=1")) == ["environment file (may contain secrets)"]
    assert scan(".env.example", b"GEMINI_API_KEY=") == []


def test_values_are_masked():
    findings = scan("notes.md", PHONE.encode())
    assert PHONE not in findings[0].sample
    assert UNI_EMAIL not in cpd.mask(UNI_EMAIL)


def test_allowlist_and_self_are_skipped():
    assert cpd.allowed("tools/check_personal_data.py", [])
    assert cpd.allowed("docs/public/sample.docx", ["docs/public/*"])
    assert not cpd.allowed("docs/other.docx", ["docs/public/*"])


def test_repository_is_clean():
    """The committed code itself must pass the check."""
    findings = cpd.run(((p, (cpd.ROOT / p).read_bytes()) for p in cpd.tracked_files() if (cpd.ROOT / p).is_file()), cpd.load_allowlist())
    assert findings == [], [f"{f.path}: {f.kind}" for f in findings]
