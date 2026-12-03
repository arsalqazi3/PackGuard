# PackGuard - AI Risk Prediction Layer
## Technical Guide & Overview
**Author:** Ammar Hussain (AI/ML Lead)  
**Project:** PackGuard - AI-Assisted Multi-Layer Software Supply-Chain Defense Platform  
**University:** FAST-NUCES, Karachi Campus  

---

### 1. Problem Statement

When developers use AI coding assistants, LLMs occasionally suggest Python package names that do not exist (**Package Hallucination**). Attackers monitor these hallucinated names and register them on PyPI with malicious payloads (**Slopsquatting**).

PackGuard's AI Risk Prediction layer combines lexical signals, PyPI metadata, typosquatting distance, and cross-model hallucination evidence from PostgreSQL using XGBoost + TreeSHAP.

---

### 2. Architecture & Code Layout

- **`gateway/contracts.py`**: Signal keys passed between Core Guard, Risk Model, and Gateway.
- **`gateway/evaluate.py`**: Collects signals, takes `max(baseline_score, model.score)`, and decides `allow` (< 0.5), `warn` (>= 0.5), or `block` (>= 0.8).
- **`core_guard/checks.py`**: `exists`, `metadata`, `typosquat`, `security` (OSV), `baseline_score`, `baseline_rules`.
- **`risk/config.py`**: Paths, `AI_SUSPICIOUS_AFFIXES`, and the 14 `FEATURE_COLUMNS` (excluding `exists_on_pypi` and `days_since_last_release` so the model learns signals beyond PyPI existence).
- **`risk/features/pipeline.py`**: `extract_features(signals)` — shared identically between training and live gateway scoring.
- **`risk/dataset/builder.py`**: Builds the real 5-group dataset (`hallucinated_missing`, hand-reviewed `hallucinated_registered`, `malicious`, `genuine_popular`, unfiltered `genuine_small`) and splits 70% train / 15% val / 15% locked held-out test (`risk/data/test/held_out.csv`).
- **`risk/dataset/signals.py`**: `build_feature_table(df)` collects gateway signals and caches them in `risk/data/cache/training_signals.sqlite`.
- **`risk/models/xgboost_model.py`**: XGBoost classifier saved as JSON (`risk/saved_models/packguard_xgboost.json`) with built-in TreeSHAP contributions.
- **`risk/models/evaluator.py`**: `ModelEvaluator` compares `Rule: risky if not on PyPI`, `Core Guard Baseline`, and `PackGuard XGBoost` overall and per group at the gateway's `0.8` block threshold.
- **`risk/evaluate_real_world.py`**: Verifies false-positive rates on 150 random genuine PyPI packages ranked 5,001–15,000 (NFR-005: `<= 1%` block, `<= 3%` warn).
- **`risk/train.py`**: End-to-end training and held-out evaluation script.
- **`risk/collect_evidence.py`**: Harvests live Gemini/Groq hallucinations + Spracklen dataset and loads `harvested_evidence.csv` into PostgreSQL `evidence`.

---

### 3. Official Evaluation Summary (`n = 362` Held-Out + `n = 150` Real-World, Seed `42`)

Dataset total: **2,410** real packages (`1,687` train / `361` val / `362` locked held-out test).

| Method | Precision | Recall | F1 | FPR | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Rule: risky if not on PyPI | 1.0000 | 0.9890 | 0.9945 | 0.0000 | 0.9945 |
| Core Guard baseline | 1.0000 | 0.9890 | 0.9945 | 0.0000 | 0.9977 |
| PackGuard XGBoost | 0.9945 | 0.9890 | 0.9917 | 0.0056 | 0.9954 |

- **Real-world false-positive check (`n = 150` genuine packages ranked 5,001–15,000):** `PackGuard XGBoost` alone produced **0 blocks (0.00%)** and **2 warns (1.33%)**, passing NFR-005 (`<= 1%` block, `<= 3%` warn).
- Full per-group breakdown, TreeSHAP examples, and honest limitations are in `risk/EVALUATION.md`.

---

### 4. Running Locally

```powershell
# Rebuild real dataset splits
python -m risk.dataset.builder

# Train and evaluate on held_out.csv
python -m risk.train

# Run 150-package real-world false-positive check
python -m risk.evaluate_real_world

# Run full test suite
pytest -q
```
