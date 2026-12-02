"""Real-world false-positive check on genuine PyPI packages ranked 5,001 to 15,000.

Run as:
    python -m risk.evaluate_real_world

Target (NFR-005): model alone blocks <= 1% and warns <= 3%.
"""
import json
import random
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pandas as pd

from gateway.evaluate import decide, evaluate
from risk.config import DATA_DIR, GROUND_TRUTH_DIR, SAVED_MODELS_DIR
from risk.features.lexical import normalize_package_name

REAL_WORLD_SEED = 42
SAMPLE_SIZE = 150


def run_real_world_check(sample_size: int = SAMPLE_SIZE, seed: int = REAL_WORLD_SEED) -> dict:
    top_path = DATA_DIR / "raw" / "top_pypi_packages.json"
    if not top_path.exists():
        raise FileNotFoundError(f"Missing {top_path}. Download top-pypi-packages-30-days.min.json first.")

    rows = json.loads(top_path.read_text(encoding="utf-8")).get("rows", [])
    # Ranked 5,001 to 15,000 (0-indexed 5000:15000)
    ranked_5k_15k = [normalize_package_name(r["project"]) for r in rows[5000:15000]]

    # Exclude any name in training data
    train_path = GROUND_TRUTH_DIR / "train.csv"
    train_names: set[str] = set()
    if train_path.exists():
        train_names = set(pd.read_csv(train_path)["package_name"].tolist())

    pool = [n for n in ranked_5k_15k if n and n not in train_names]
    rng = random.Random(seed)
    sample = rng.sample(pool, min(sample_size, len(pool)))

    print(f"Evaluating {len(sample)} random genuine PyPI packages (ranked 5,001-15,000, seed={seed})...")

    def _eval_one(name: str):
        res = evaluate(name)
        return name, res

    with ThreadPoolExecutor(8) as executor:
        results = list(executor.map(_eval_one, sample))

    counts = {
        "model": {"allow": 0, "warn": 0, "block": 0},
        "baseline": {"allow": 0, "warn": 0, "block": 0},
        "final": {"allow": 0, "warn": 0, "block": 0},
    }
    blocked_by_model = []
    warned_by_model = []
    records = []

    for name, res in results:
        ms = res.signals.get("model_score")
        bs = res.signals.get("baseline_score")
        m_dec = decide(float(ms)) if ms is not None else "allow"
        b_dec = decide(float(bs)) if bs is not None else "allow"
        f_dec = res.decision

        counts["model"][m_dec] += 1
        counts["baseline"][b_dec] += 1
        counts["final"][f_dec] += 1

        if m_dec == "block":
            blocked_by_model.append((name, ms, res.signals.get("model_reasons", [])))
        elif m_dec == "warn":
            warned_by_model.append((name, ms, res.signals.get("model_reasons", [])))

        records.append({
            "package_name": name,
            "model_score": ms,
            "model_decision": m_dec,
            "baseline_score": bs,
            "baseline_decision": b_dec,
            "final_decision": f_dec,
            "model_reasons": "; ".join(res.signals.get("model_reasons", [])),
        })

    SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)
    out_csv = SAVED_MODELS_DIR / "real_world_check.csv"
    pd.DataFrame(records).to_csv(out_csv, index=False)

    n = len(results)
    m_block_pct = counts["model"]["block"] / n * 100
    m_warn_pct = counts["model"]["warn"] / n * 100

    print("\n" + "=" * 70)
    print(f"REAL-WORLD FALSE-POSITIVE CHECK (n={n}, ranked 5,001-15,000, seed={seed})")
    print("=" * 70)
    for layer in ("model", "baseline", "final"):
        c = counts[layer]
        print(f"{layer:10s}: allow={c['allow']:3d} ({c['allow']/n*100:5.2f}%)  "
              f"warn={c['warn']:2d} ({c['warn']/n*100:5.2f}%)  "
              f"block={c['block']:2d} ({c['block']/n*100:5.2f}%)")

    print(f"\nNFR-005 Target (model block <= 1%, warn <= 3%): "
          f"block={m_block_pct:.2f}%, warn={m_warn_pct:.2f}% -> "
          f"{'PASS' if m_block_pct <= 1.0 and m_warn_pct <= 3.0 else 'FAIL'}")

    if blocked_by_model:
        print("\nBlocked by model:")
        for name, ms, reasons in blocked_by_model:
            print(f"  - {name} (score={ms:.4f}): {reasons}")
    if warned_by_model:
        print("\nWarned by model:")
        for name, ms, reasons in warned_by_model:
            print(f"  - {name} (score={ms:.4f}): {reasons}")

    print(f"\nSaved detailed results to {out_csv}")
    return counts


if __name__ == "__main__":
    run_real_world_check()
