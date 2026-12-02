"""Real dataset builder for PackGuard AI Risk Prediction.

Builds a labelled dataset (package_name, label, group) from real sources:
- hallucinated_missing    (1): Spracklen + Gemini/Groq names not on PyPI
- hallucinated_registered (1): Reviewed hallucinated names registered on PyPI (slopsquats/stubs)
- malicious               (1): OSSF MAL- PyPI advisories (ossf/malicious-packages)
- genuine_popular         (0): Sample from core_guard/data/top_packages.txt
- genuine_small           (0): Verified PyPI packages outside top 15k, >=1 yr old, with repo link

Splits 70% train / 15% validation / 15% locked held-out test, stratified by group.
"""
import csv
import json
import random
import sys
from pathlib import Path

import pandas as pd
from sklearn.model_selection import train_test_split

from core_guard import checks
from risk.config import DATA_DIR, GROUND_TRUTH_DIR, HELD_OUT_PATH, TEST_DIR
from risk.features.lexical import normalize_package_name

RANDOM_SEED = 42
RAW_DIR = DATA_DIR / "raw"
EVIDENCE_CSV = DATA_DIR / "harvested_evidence.csv"


def _load_hallucinated_groups(max_missing: int = 600) -> tuple[list[dict], list[dict]]:
    """Build hallucinated_registered (reviewed) and hallucinated_missing lists."""
    reg_meta_path = RAW_DIR / "non_top_registered_meta.json"
    reg_cands_path = RAW_DIR / "hallucinated_registered_candidates.json"

    registered_names: set[str] = set()
    registered_rows: list[dict] = []

    if reg_cands_path.exists():
        for item in json.loads(reg_cands_path.read_text(encoding="utf-8")):
            registered_names.add(normalize_package_name(item["name"]))

    stdlib = getattr(sys, "stdlib_module_names", set())
    if reg_meta_path.exists():
        for entry in json.loads(reg_meta_path.read_text(encoding="utf-8")):
            name = normalize_package_name(entry["name"])
            if not name or name in stdlib:
                continue
            m = entry.get("meta") or {}
            first = str(m.get("first_upload") or "")
            rel = m.get("releases") or 0
            desc = m.get("description_length") or 0
            repo = m.get("has_repository")
            # Exclude clearly established genuine packages
            is_established = rel >= 5 and desc >= 200 and first and first < "2023"
            if not is_established and (
                first >= "2023-01-01"
                or (rel <= 2 and desc < 100 and not repo)
                or rel == 0
            ):
                registered_rows.append({
                    "package_name": name,
                    "label": 1,
                    "group": "hallucinated_registered",
                    "source": "spracklen_registered_reviewed",
                })

    missing_candidates: dict[str, str] = {}
    if EVIDENCE_CSV.exists():
        with EVIDENCE_CSV.open(encoding="utf-8") as f:
            for r in csv.DictReader(f):
                name = normalize_package_name(r.get("name", ""))
                if not name or name in registered_names:
                    continue
                missing_candidates.setdefault(name, r.get("source", "evidence"))

    rng = random.Random(RANDOM_SEED)
    missing_names = sorted(missing_candidates)
    if len(missing_names) > max_missing:
        missing_names = rng.sample(missing_names, max_missing)

    missing_rows = [
        {
            "package_name": n,
            "label": 1,
            "group": "hallucinated_missing",
            "source": missing_candidates[n],
        }
        for n in missing_names
    ]
    return missing_rows, registered_rows


def _load_malicious(max_count: int = 600) -> list[dict]:
    """Load OSSF MAL- PyPI package names."""
    mal_path = RAW_DIR / "ossf_malicious_pypi.txt"
    if not mal_path.exists():
        raise FileNotFoundError(
            f"Missing {mal_path}. Extract PyPI names from ossf/malicious-packages first."
        )
    names = sorted({
        normalize_package_name(line.strip())
        for line in mal_path.read_text(encoding="utf-8").splitlines()
        if line.strip()
    })
    names = [n for n in names if n]
    rng = random.Random(RANDOM_SEED)
    if len(names) > max_count:
        names = rng.sample(names, max_count)
    return [
        {"package_name": n, "label": 1, "group": "malicious", "source": "ossf_mal"}
        for n in names
    ]


def _load_genuine_popular(exclude: set[str], max_count: int = 600) -> list[dict]:
    """Sample genuine popular packages from core_guard/data/top_packages.txt."""
    top = [normalize_package_name(n) for n in checks.load_top_packages()]
    pool = sorted({n for n in top if n and n not in exclude})
    rng = random.Random(RANDOM_SEED)
    if len(pool) > max_count:
        pool = rng.sample(pool, max_count)
    return [
        {"package_name": n, "label": 0, "group": "genuine_popular", "source": "top_5000"}
        for n in pool
    ]


def _load_genuine_small(exclude: set[str], max_count: int = 600) -> list[dict]:
    """Load verified genuine_small packages (outside top 15k, >=1yr old, with repo link)."""
    small_path = RAW_DIR / "genuine_small_candidates.json"
    if not small_path.exists():
        raise FileNotFoundError(f"Missing {small_path}.")
    items = json.loads(small_path.read_text(encoding="utf-8"))
    rows = []
    for item in items:
        n = normalize_package_name(item["name"])
        if n and n not in exclude:
            rows.append({
                "package_name": n,
                "label": 0,
                "group": "genuine_small",
                "source": "pypi_outside_top15k",
            })
        if len(rows) >= max_count:
            break
    return rows


def build_and_split_dataset() -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Build real dataset, deduplicate by PEP 503 name, and save 70/15/15 stratified splits."""
    missing_rows, registered_rows = _load_hallucinated_groups()
    malicious_rows = _load_malicious()

    risky_names = {
        r["package_name"] for r in (missing_rows + registered_rows + malicious_rows)
    }
    popular_rows = _load_genuine_popular(exclude=risky_names)
    small_rows = _load_genuine_small(
        exclude=risky_names | {r["package_name"] for r in popular_rows}
    )

    # Priority order for deduplication: malicious > hallucinated_registered > hallucinated_missing > genuine_*
    ordered = malicious_rows + registered_rows + missing_rows + popular_rows + small_rows
    seen: set[str] = set()
    deduped: list[dict] = []
    for row in ordered:
        name = row["package_name"]
        if name not in seen:
            seen.add(name)
            deduped.append(row)

    df = pd.DataFrame(deduped)

    # Stratified 70% train / 15% val / 15% locked held-out test
    train_df, temp_df = train_test_split(
        df, test_size=0.30, random_state=RANDOM_SEED, stratify=df["group"]
    )
    val_df, test_df = train_test_split(
        temp_df, test_size=0.50, random_state=RANDOM_SEED, stratify=temp_df["group"]
    )

    GROUND_TRUTH_DIR.mkdir(parents=True, exist_ok=True)
    TEST_DIR.mkdir(parents=True, exist_ok=True)

    cols = ["package_name", "label", "group"]
    df.to_csv(GROUND_TRUTH_DIR / "dataset_provenance.csv", index=False)
    train_df[cols].to_csv(GROUND_TRUTH_DIR / "train.csv", index=False)
    val_df[cols].to_csv(GROUND_TRUTH_DIR / "val.csv", index=False)
    test_df[cols].to_csv(HELD_OUT_PATH, index=False)

    print(f"Total dataset: {len(df)} packages (seed={RANDOM_SEED})")
    print("Counts by group:")
    print(df.groupby(["group", "label"]).size().to_string())
    print(f"\nSplits saved -> train: {len(train_df)}, val: {len(val_df)}, held_out: {len(test_df)}")
    return train_df[cols], val_df[cols], test_df[cols]


if __name__ == "__main__":
    build_and_split_dataset()
