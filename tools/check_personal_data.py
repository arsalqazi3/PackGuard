"""Warn about personal data, secrets and documents before they reach the public repo.

Usage:
    python tools/check_personal_data.py            # every tracked file
    python tools/check_personal_data.py --staged   # only files staged for the next commit
    python tools/check_personal_data.py FILE ...   # specific files
    python tools/check_personal_data.py --history  # every file in every commit of every branch

Exits with code 1 when something is found, so CI and the pre-commit hook fail
and show the warning. Found values are masked in the output.

Word, PowerPoint and Excel files are opened and their text and author metadata
are scanned too. A path can be allowed on purpose by adding a glob for it to
.personal-data-allowlist (one per line).
"""
import argparse
import fnmatch
import io
import re
import subprocess
import sys
import zipfile
from dataclasses import dataclass
from pathlib import Path

def _repo_root() -> Path:
    """The git repository the command is run from, so the script works in any checkout."""
    try:
        out = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=True)
        return Path(out.stdout.strip())
    except (subprocess.CalledProcessError, FileNotFoundError):
        return Path(__file__).resolve().parent.parent


ROOT = _repo_root()
ALLOWLIST_FILE = ROOT / ".personal-data-allowlist"
SELF = {"tools/check_personal_data.py", "tests/test_check_personal_data.py"}
MAX_BYTES = 20 * 1024 * 1024

OFFICE = {".docx", ".pptx", ".xlsx", ".odt", ".odp", ".ods"}
DOCUMENTS = OFFICE | {".doc", ".ppt", ".xls", ".pdf", ".rtf"}
SKIP_BINARY = {".png", ".jpg", ".jpeg", ".gif", ".ico", ".svg", ".woff", ".woff2", ".ttf", ".zip", ".gz", ".whl", ".sqlite", ".db"}

# Placeholder or service addresses that are fine to commit.
SAFE_EMAIL = re.compile(
    r"@((example|company|domain|yourdomain|test|email|mail)\.(com|org|net)|users\.noreply\.github\.com|noreply\.github\.com|localhost)$",
    re.I,
)
# A document that mentions CGPA and contains grade-like numbers anywhere (for example in a table).
CGPA_WORD = re.compile(r"\bC?GPA\b", re.I)
GRADE = re.compile(r"(?<![\d.])[0-4]\.\d{2}(?![\d.])")
# Kinds that are reported but do not fail the check.
NOTICES = {"document file (check it contains no personal data)"}

PATTERNS = [
    ("Pakistani phone number", re.compile(r"(?:\+92|0092|\b0)[\s-]?3\d{2}[\s-]?\d{7}\b")),
    ("CNIC number", re.compile(r"\b\d{5}-\d{7}-\d\b")),
    ("FAST student ID", re.compile(r"\b\d{2}[IKLPF]-\d{4}\b")),
    ("CGPA / GPA", re.compile(r"\bC?GPA\b\W{0,12}[0-4]\.\d{1,2}\b", re.I)),
    ("email address", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")),
    ("Google API key", re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b")),
    ("Groq API key", re.compile(r"\bgsk_[0-9A-Za-z]{20,}\b")),
    ("OpenAI-style API key", re.compile(r"\bsk-[A-Za-z0-9_-]{20,}\b")),
    ("GitHub token", re.compile(r"\b(ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,})\b")),
    ("AWS access key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("private key", re.compile("-----BEGIN [A-Z ]*" + "PRIVATE KEY-----")),
]


@dataclass
class Finding:
    path: str
    kind: str
    sample: str
    line: int | None = None


def mask(value: str) -> str:
    value = value.strip()
    if "@" in value:
        user, _, domain = value.partition("@")
        return f"{user[:2]}***@{domain}"
    if len(value) <= 4:
        return "*" * len(value)
    return value[:3] + "*" * (len(value) - 5) + value[-2:]


def load_allowlist() -> list[str]:
    if not ALLOWLIST_FILE.exists():
        return []
    lines = ALLOWLIST_FILE.read_text(encoding="utf-8").splitlines()
    return [line.strip() for line in lines if line.strip() and not line.startswith("#")]


def office_text(data: bytes) -> str:
    """Text and author metadata from a Word, PowerPoint or Excel file."""
    try:
        z = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile:
        return ""
    parts = []
    for name in z.namelist():
        if name.endswith(".xml"):
            xml = z.read(name).decode("utf-8", "ignore")
            parts.append(" ".join(re.findall(r">([^<]+)<", xml)))
    return "\n".join(parts)


def scan_text(path: str, text: str, findings: list[Finding], document: bool = False) -> None:
    if document and CGPA_WORD.search(text) and GRADE.search(text):
        findings.append(Finding(path, "CGPA / GPA", "CGPA with grade values"))
    for number, line in enumerate(text.splitlines(), start=1):
        for kind, pattern in PATTERNS:
            for match in pattern.finditer(line):
                value = match.group(0)
                if kind == "email address" and SAFE_EMAIL.search(value):
                    continue
                findings.append(Finding(path, kind, mask(value), number))


def scan_blob(path: str, data: bytes, findings: list[Finding]) -> None:
    suffix = Path(path).suffix.lower()
    name = Path(path).name
    if name == ".env" or (name.startswith(".env.") and name != ".env.example"):
        findings.append(Finding(path, "environment file (may contain secrets)", name))
    if suffix in DOCUMENTS:
        findings.append(Finding(path, "document file (check it contains no personal data)", suffix))
    if len(data) > MAX_BYTES or suffix in SKIP_BINARY:
        return
    if suffix in OFFICE:
        scan_text(path, office_text(data), findings, document=True)
    elif b"\0" not in data[:4096]:
        scan_text(path, data.decode("utf-8", "ignore"), findings)


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=True).stdout


def tracked_files() -> list[str]:
    return [p for p in git("ls-files", "-z").split("\0") if p]


def staged_files() -> list[str]:
    out = git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z")
    return [p for p in out.split("\0") if p]


def staged_blob(path: str) -> bytes:
    return subprocess.run(["git", "show", f":{path}"], cwd=ROOT, capture_output=True, check=True).stdout


def history_blobs():
    """(path, blob id) for every file version in every commit reachable from any branch."""
    objects = git("rev-list", "--all", "--objects")
    typed = subprocess.run(
        ["git", "cat-file", "--batch-check=%(objecttype) %(objectname) %(rest)"],
        cwd=ROOT, input=objects, capture_output=True, text=True, check=True,
    ).stdout
    seen = set()
    for line in typed.splitlines():
        kind, _, rest = line.partition(" ")
        sha, _, path = rest.partition(" ")
        if kind == "blob" and path and sha not in seen:
            seen.add(sha)
            yield path, sha


def allowed(path: str, allowlist: list[str]) -> bool:
    return path in SELF or any(fnmatch.fnmatch(path, glob) for glob in allowlist)


def run(paths_and_data, allowlist) -> list[Finding]:
    findings: list[Finding] = []
    for path, data in paths_and_data:
        if not allowed(path, allowlist):
            scan_blob(path, data, findings)
    return findings


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("files", nargs="*", help="files to scan (default: every tracked file)")
    parser.add_argument("--staged", action="store_true", help="scan only files staged for the next commit")
    parser.add_argument("--history", action="store_true", help="scan every file in every commit of every branch")
    args = parser.parse_args(argv)
    allowlist = load_allowlist()

    if args.history:
        items = ((path, subprocess.run(["git", "cat-file", "-p", sha], cwd=ROOT, capture_output=True).stdout)
                 for path, sha in history_blobs())
    elif args.staged:
        items = ((p, staged_blob(p)) for p in staged_files())
    else:
        files = args.files or tracked_files()
        items = ((p, (ROOT / p).read_bytes() if (ROOT / p).is_file() else Path(p).read_bytes()) for p in files)

    findings = run(items, allowlist)
    problems = [f for f in findings if f.kind not in NOTICES]
    notices = [f for f in findings if f.kind in NOTICES]

    for f in notices:
        print(f"NOTE: {f.path}: {f.kind}")
    if not problems:
        print("No personal data or secrets found.")
        return 0

    print("\nWARNING: possible personal data or secrets found.\n")
    for f in problems:
        where = f"{f.path}:{f.line}" if f.line else f.path
        print(f"  {where}: {f.kind} ({f.sample})")
    print("\nThe repository is public. Remove these before committing or pushing.")
    print("If a match is a false positive, add the file's path to .personal-data-allowlist.")
    if args.history:
        print("Findings in history stay visible in old commits even after the file is deleted.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
