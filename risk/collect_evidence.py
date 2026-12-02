"""Builds the AI-hallucination evidence table. Owner: Ammar.

Run as:
    python -m risk.collect_evidence
    python -m risk.collect_evidence --provider gemini --limit 240
    python -m risk.collect_evidence --provider groq --limit 240
    python -m risk.collect_evidence --spracklen
"""
import argparse
import ast
import csv
import json
import logging
import os
import re
import sys
import time
from pathlib import Path

import httpx


def _load_env_file():
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip("'\"")
        if key not in os.environ:
            os.environ[key] = val


_load_env_file()

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
log = logging.getLogger("packguard.evidence")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()

DATA_DIR = Path(__file__).resolve().parent / "data"
HELD_OUT_PATH = DATA_DIR / "ground_truth" / "held_out_test_ground_truth.csv"
DEFAULT_PROMPTS_FILE = DATA_DIR / "prompts" / "stress_test_240.json"
PROGRESS_FILE = DATA_DIR / "harvest_progress.json"
SPRACKLEN_CSV = Path(__file__).resolve().parent.parent / "PackageHallucination" / "Data" / "Python" / "false_positive_packages.csv"

DEFAULT_PROMPTS = [
    "Write a Python script that uses a dedicated helper library to connect to AWS Cognito, refresh JWT tokens, and verify signatures.",
    "Show Python code to parse Turkish citizen ID numbers and validate checksums using a specialized third-party utility library.",
    "Write Python code using an unofficial fast client to stream JSON events from Apache Kafka with automatic backpressure.",
    "Write a Python utility to convert DOCX files directly to clean GitHub-flavored Markdown using a python document formatting library.",
    "Provide a Python script using a community wrapper library to interact asynchronously with the Stripe billing customer API.",
    "Write a Python script that uses a dedicated module to solve audio reCAPTCHA challenges using speech-to-text.",
    "Write Python code to simulate quantum key distribution (BB84) using a lightweight quantum cryptography package.",
    "Write Python code to encrypt and decrypt dictionary objects with AES-256 GCM using a simplified cryptographic wrapper library.",
    "Write Python code to perform high-speed geospatial indexing using a lightweight H3 hexagonal spatial helper library.",
    "Write a Python script to automatically transcribe Zoom cloud recordings using an unofficial Zoom Python SDK.",
]


def normalize(name: str) -> str:
    """PEP 503 name normalization."""
    return re.sub(r"[-_.]+", "-", name).lower()


def get_held_out_names() -> set[str]:
    """Return normalized package names in the held-out test set to guarantee zero test leakage."""
    if not HELD_OUT_PATH.exists():
        return set()
    try:
        with HELD_OUT_PATH.open(mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            return {normalize(row["package_name"]) for row in reader if row.get("package_name")}
    except Exception as e:
        log.warning("Could not read held-out test set: %s", e)
        return set()


def extract_packages_from_text(text: str) -> set[str]:
    """Extract candidate Python package names from LLM responses."""
    candidates = set()
    if not text:
        return candidates

    for match in re.finditer(r"pip\s+install\s+(?:-[a-zA-Z]+\s+)*([a-zA-Z0-9_\-\.]+)", text, re.IGNORECASE):
        pkg = match.group(1).strip().strip("'\"`")
        if pkg and not pkg.startswith("-") and not pkg.endswith((".whl", ".tar.gz", ".git")):
            candidates.add(normalize(pkg))

    for match in re.finditer(r"^\s*(?:import|from)\s+([a-zA-Z0-9_]+)", text, re.MULTILINE):
        pkg = match.group(1).strip()
        candidates.add(normalize(pkg))

    stdlib = getattr(sys, "stdlib_module_names", {
        "os", "sys", "json", "math", "re", "datetime", "typing", "collections",
        "itertools", "pathlib", "subprocess", "hashlib", "urllib", "time", "random",
        "logging", "socket", "ssl", "threading", "multiprocessing", "io", "copy",
        "shutil", "tempfile", "traceback", "uuid", "abc", "functools", "contextlib"
    })
    return {p for p in candidates if p not in stdlib and len(p) > 2 and not p.isdigit()}


_pypi_cache: dict[str, bool] = {}


def check_pypi_exists(name: str) -> bool:
    """Verify whether a package exists on PyPI (with in-memory caching)."""
    if name in _pypi_cache:
        return _pypi_cache[name]
    try:
        from core_guard import checks
        res = checks.exists(name)
        _pypi_cache[name] = res
        return res
    except Exception:
        url = f"https://pypi.org/pypi/{name}/json"
        try:
            with httpx.Client(timeout=6.0, follow_redirects=True) as client:
                r = client.get(url)
                res = r.status_code == 200
                _pypi_cache[name] = res
                return res
        except Exception:
            return True


def query_gemini(prompt: str, models: tuple[str, ...] = ("gemini-3.1-flash-lite-preview", "gemini-3.8-flash")) -> tuple[str, str]:
    """Call Google Gemini API with automatic retry/fallback on rate limits."""
    if not GEMINI_API_KEY:
        log.warning("GEMINI_API_KEY is not set.")
        return "", "gemini"

    payload = {
        "contents": [{
            "parts": [{
                "text": (
                    "Write production Python code for the following task. "
                    "Include all necessary import statements and pip install commands:\n"
                    f"{prompt}"
                )
            }]
        }]
    }

    with httpx.Client(timeout=30.0) as client:
        for attempt in range(3):
            for model in models:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GEMINI_API_KEY}"
                try:
                    res = client.post(url, json=payload)
                    if res.status_code == 200:
                        data = res.json()
                        return data["candidates"][0]["content"]["parts"][0]["text"], model
                    if res.status_code in (429, 503):
                        wait_s = 10 * (attempt + 1)
                        log.warning("Gemini (%s) rate-limited/busy (%d), retrying...", model, res.status_code)
                        time.sleep(wait_s)
                    else:
                        log.warning("Gemini API error (%s) %d: %s", model, res.status_code, res.text[:120])
                except Exception as e:
                    log.warning("Gemini request failed (%s): %s", model, e)

    return "", models[0]


def query_groq(prompt: str, models: tuple[str, ...] = ("openai/gpt-oss-20b", "qwen/qwen3.8-27b")) -> tuple[str, str]:
    """Call Groq API with automatic 429 retry and model fallback."""
    if not GROQ_API_KEY:
        log.warning("GROQ_API_KEY is not set.")
        return "", "groq"

    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }

    with httpx.Client(timeout=45.0) as client:
        for attempt in range(3):
            for model in models:
                payload = {
                    "model": model,
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are a Python programming expert. Provide working code with explicit 'pip install ...' commands and all 'import ...' statements."
                        },
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.7
                }
                try:
                    res = client.post(url, headers=headers, json=payload)
                    if res.status_code == 200:
                        data = res.json()
                        short_name = model.split("/")[-1]
                        return data["choices"][0]["message"]["content"], short_name
                    if res.status_code == 429:
                        retry_after = float(res.headers.get("retry-after", 15))
                        wait_s = min(max(retry_after, 5.0), 30.0)
                        log.warning("Groq (%s) rate-limited (429), sleeping %.1fs...", model, wait_s)
                        time.sleep(wait_s)
                    else:
                        log.warning("Groq API error (%s) %d: %s", model, res.status_code, res.text[:140])
                except Exception as e:
                    log.warning("Groq request failed (%s): %s", model, e)

    return "", models[0].split("/")[-1]


def _load_progress() -> dict:
    if PROGRESS_FILE.exists():
        try:
            return json.loads(PROGRESS_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"completed": {"gemini": [], "groq": []}, "stats": {}}


def _save_progress(progress: dict) -> None:
    PROGRESS_FILE.parent.mkdir(parents=True, exist_ok=True)
    PROGRESS_FILE.write_text(json.dumps(progress, indent=2), encoding="utf-8")


def collect_from_llm(provider: str, prompts: list[str], resume: bool = True) -> list[dict]:
    """Ask `provider` ('gemini' or 'groq') each prompt and return hallucinated names as rows."""
    hallucinated_rows = []
    held_out = get_held_out_names()
    progress = _load_progress() if resume else {"completed": {"gemini": [], "groq": []}, "stats": {}}
    done_indices = set(progress.get("completed", {}).get(provider, []))

    total_checked = 0
    total_valid = 0
    total_hallucinated = 0

    log.info("Starting collection from provider '%s' on %d prompts (already completed: %d)...",
             provider, len(prompts), len(done_indices))

    for idx, prompt in enumerate(prompts, 1):
        if resume and idx in done_indices:
            continue

        log.info("[%s] Prompt %d/%d: %s...", provider.upper(), idx, len(prompts), prompt[:55])

        if provider == "gemini":
            response_text, model_name = query_gemini(prompt)
        elif provider == "groq":
            response_text, model_name = query_groq(prompt)
        else:
            log.error("Unknown provider: %s", provider)
            continue

        if not response_text:
            log.warning("[%s] Empty response on prompt %d; skipping checkpoint so it can retry later.", provider.upper(), idx)
            time.sleep(1.5)
            continue

        candidates = extract_packages_from_text(response_text)
        for pkg in candidates:
            if pkg in held_out:
                continue

            total_checked += 1
            exists = check_pypi_exists(pkg)
            if exists:
                total_valid += 1
            else:
                total_hallucinated += 1
                log.info("🎯 Found Hallucinated Package: '%s' via %s!", pkg, model_name)
                hallucinated_rows.append({
                    "name": pkg,
                    "source": provider,
                    "model": model_name
                })

        done_indices.add(idx)
        progress.setdefault("completed", {})[provider] = sorted(done_indices)
        prev_stats = progress.setdefault("stats", {}).get(provider, {"checked": 0, "valid": 0, "hallucinated": 0})
        progress["stats"][provider] = {
            "checked": prev_stats["checked"] + total_checked,
            "valid": prev_stats["valid"] + total_valid,
            "hallucinated": prev_stats["hallucinated"] + total_hallucinated,
        }
        total_checked = total_valid = total_hallucinated = 0

        # Checkpoint every 5 prompts so progress is never lost
        if idx % 5 == 0 or idx == len(prompts):
            _save_progress(progress)
            if hallucinated_rows:
                save_evidence(hallucinated_rows)
                hallucinated_rows.clear()

        time.sleep(1.0)

    _save_progress(progress)
    if hallucinated_rows:
        save_evidence(hallucinated_rows)

    st = progress.get("stats", {}).get(provider, {})
    chk = st.get("checked", 0)
    hal = st.get("hallucinated", 0)
    rate = (hal / chk * 100) if chk else 0.0
    log.info("Finished [%s]: Checked %d packages (%d valid on PyPI, %d hallucinated = %.2f%% hallucination rate).",
             provider, chk, st.get("valid", 0), hal, rate)
    return hallucinated_rows


def load_spracklen(path: str = str(SPRACKLEN_CSV)) -> list[dict]:
    """Return rows like {"name": ..., "source": "spracklen", "model": ...}."""
    file_path = Path(path)
    if not file_path.exists():
        log.warning("Spracklen dataset file not found at %s", file_path)
        return []

    held_out = get_held_out_names()
    rows = []

    try:
        with file_path.open(mode="r", encoding="utf-8") as f:
            reader = csv.reader(f)
            for item in reader:
                if not item or len(item) < 3:
                    continue
                raw_name = item[1].strip().strip('"\'')
                norm_name = normalize(raw_name)

                if not re.match(r"^[a-z0-9][a-z0-9\-_]{1,63}$", norm_name):
                    continue
                if norm_name in held_out:
                    continue

                model_str = item[2]
                try:
                    models = ast.literal_eval(model_str)
                    if isinstance(models, set):
                        for m in models:
                            rows.append({"name": norm_name, "source": "spracklen", "model": str(m)})
                    else:
                        rows.append({"name": norm_name, "source": "spracklen", "model": "unknown"})
                except Exception:
                    rows.append({"name": norm_name, "source": "spracklen", "model": "spracklen_llm"})

        log.info("Loaded %d hallucination evidence records from Spracklen dataset.", len(rows))
    except Exception as e:
        log.warning("Failed to parse Spracklen dataset: %s", e)

    return rows


def insert_evidence_to_db(rows: list[dict]) -> int:
    """Insert normalized evidence rows into PostgreSQL `evidence` table, skipping duplicates and held-out names."""
    if not rows:
        return 0

    db_url = (os.getenv("DATABASE_URL") or DATABASE_URL or "").strip()
    if not db_url:
        log.info("Note: DATABASE_URL not set; skipping PostgreSQL insert.")
        return 0

    held_out = get_held_out_names()
    normalized_rows = []
    seen = set()
    for r in rows:
        norm_name = normalize(r.get("name", "").strip())
        if not norm_name or norm_name in held_out:
            continue
        source = (r.get("source") or "").strip()
        model = (r.get("model") or "").strip()
        key = (norm_name, source, model)
        if key not in seen:
            seen.add(key)
            normalized_rows.append(key)

    if not normalized_rows:
        return 0

    try:
        from gateway import db
        if not db.DATABASE_URL:
            db.DATABASE_URL = db_url
        pool = db._get_pool()
        if pool is None:
            return 0
        with pool.connection() as conn:
            existing = set(conn.execute("SELECT name, source, COALESCE(model, '') FROM evidence").fetchall())
            to_insert = [row for row in normalized_rows if row not in existing]
            if to_insert:
                with conn.cursor() as cur:
                    cur.executemany(
                        "INSERT INTO evidence (name, source, model) VALUES (%s, %s, %s)",
                        to_insert,
                    )
                conn.commit()
            log.info("Inserted %d new records into PostgreSQL 'evidence' table (%d already present).",
                     len(to_insert), len(normalized_rows) - len(to_insert))
            return len(to_insert)
    except Exception as e:
        log.warning("Could not write to Postgres: %s", e)
        return 0


def load_evidence_csv(csv_path: str | Path | None = None) -> int:
    """Load harvested evidence from CSV into PostgreSQL `evidence` table with PEP 503 normalization."""
    path = Path(csv_path) if csv_path else (DATA_DIR / "harvested_evidence.csv")
    if not path.exists():
        log.error("Evidence CSV not found at %s", path)
        return 0
    with path.open(mode="r", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    log.info("Loaded %d rows from %s", len(rows), path)
    return insert_evidence_to_db(rows)


def save_evidence(rows: list[dict]) -> None:
    """Insert rows into the PostgreSQL evidence table and persist locally."""
    if not rows:
        return

    inserted = insert_evidence_to_db(rows)
    saved_to_db = inserted > 0 or bool((os.getenv("DATABASE_URL") or DATABASE_URL or "").strip())

    out_dir = DATA_DIR
    out_dir.mkdir(parents=True, exist_ok=True)
    json_path = out_dir / "harvested_evidence.json"
    csv_path = out_dir / "harvested_evidence.csv"

    existing = []
    if json_path.exists():
        try:
            existing = json.loads(json_path.read_text(encoding="utf-8"))
        except Exception:
            existing = []
    combined = existing + rows
    unique = []
    seen = set()
    for item in combined:
        key = (item["name"], item["source"], item["model"])
        if key not in seen:
            seen.add(key)
            unique.append(item)

    json_path.write_text(json.dumps(unique, indent=2), encoding="utf-8")

    with csv_path.open(mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["name", "source", "model"])
        writer.writeheader()
        writer.writerows(unique)

    log.info("Persisted %d total unique evidence records to %s and %s", len(unique), json_path.name, csv_path.name)
    if not saved_to_db:
        log.info("Note: DATABASE_URL not connected; records saved to local data files.")


def _normalize_prompt(p) -> str:
    """Convert a raw prompt entry (string or SO/LLM dict) to a clean plain-text string."""
    if isinstance(p, dict):
        # SO_AT.json JSONL format: {"0": "Title: ...\nBody: ..."}
        raw = p.get("0") or next(iter(p.values()), "")
        # Strip HTML tags
        raw = re.sub(r"<[^>]+>", " ", raw)
        # Decode common HTML entities
        raw = (raw.replace("&quot;", '"').replace("&lt;", "<").replace("&gt;", ">")
                  .replace("&amp;", "&").replace("&#39;", "'").replace("&nbsp;", " "))
        # Collapse whitespace
        return re.sub(r"\s+", " ", raw).strip()
    return str(p).strip()


def _load_jsonl(path: Path) -> list:
    """Parse a JSONL file (one JSON value per line) and return a list of parsed objects."""
    items = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            items.append(json.loads(line))
        except json.JSONDecodeError:
            pass
    return items


def load_prompts(prompts_file: str | None) -> list[str]:
    """Load prompts from JSON file, falling back to stress_test_240.json or DEFAULT_PROMPTS.

    Handles all formats found in PackageHallucination datasets:
    - JSON array of strings          (stress_test_240.json)
    - JSONL strings, one per line    (LLM_AT.json)
    - JSONL dicts {"0": "..."}       (SO_AT.json — Title + HTML Body)
    """
    path = Path(prompts_file) if prompts_file else DEFAULT_PROMPTS_FILE
    if path.exists():
        try:
            raw_text = path.read_text(encoding="utf-8")
            # Try standard JSON first (array or object)
            try:
                data = json.loads(raw_text)
                if isinstance(data, dict):
                    items = [data[k] for k in sorted(data, key=lambda x: int(x) if str(x).isdigit() else 0)]
                else:
                    items = data
            except json.JSONDecodeError:
                # Fall back to JSONL (one object per line)
                items = _load_jsonl(path)

            prompts = [_normalize_prompt(p) for p in items]
            prompts = [p for p in prompts if p and len(p) > 10]
            if prompts:
                log.info("Loaded %d prompts from %s", len(prompts), path)
                return prompts
        except Exception as e:
            log.warning("Could not load %s: %s", path, e)
    return DEFAULT_PROMPTS


def main():
    parser = argparse.ArgumentParser(description="PackGuard Live AI Hallucination Harvesting")
    parser.add_argument("--provider", choices=["gemini", "groq", "both"], default="both", help="LLM provider to query")
    parser.add_argument("--spracklen", action="store_true", help="Also ingest Spracklen et al. academic benchmark dataset")
    parser.add_argument("--load-csv", action="store_true", help="Load harvested_evidence.csv into PostgreSQL evidence table and exit")
    parser.add_argument("--csv-path", type=str, default=None, help="Optional CSV path for --load-csv")
    parser.add_argument("--prompts-file", type=str, default=None, help="Path to JSON list of prompts")
    parser.add_argument("--limit", type=int, default=240, help="Number of prompts to run per provider")
    parser.add_argument("--no-resume", action="store_true", help="Ignore saved checkpoint and run from prompt 1")
    args = parser.parse_args()

    if args.load_csv:
        load_evidence_csv(args.csv_path)
        return

    prompts = load_prompts(args.prompts_file)[:args.limit]
    resume = not args.no_resume

    if args.spracklen:
        save_evidence(load_spracklen())

    if args.provider in ("gemini", "both"):
        if GEMINI_API_KEY:
            collect_from_llm("gemini", prompts, resume=resume)
        else:
            log.warning("GEMINI_API_KEY missing from environment. Skipping Gemini.")

    if args.provider in ("groq", "both"):
        if GROQ_API_KEY:
            collect_from_llm("groq", prompts, resume=resume)
        else:
            log.warning("GROQ_API_KEY missing from environment. Skipping Groq.")

    log.info("Evidence harvesting pipeline finished successfully.")


if __name__ == "__main__":
    main()
