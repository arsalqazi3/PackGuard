# PackGuard - AI Risk Prediction Layer
## Technical Guide & Overview
**Author:** Ammar Hussain (AI/ML Lead)  
**Project:** PackGuard - AI-Assisted Multi-Layer Software Supply-Chain Defense Platform  
**University:** FAST-NUCES, Karachi Campus  

---

### 1. Problem Statement

When developers use AI coding assistants, LLMs occasionally suggest Python package names that do not exist (**Package Hallucination**). Attackers monitor these hallucinated names and register them on PyPI with malicious payloads (**Slopsquatting**).

A simple *"does this package exist on PyPI?"* check cannot catch slopsquatting once the package is registered. PackGuard's AI Risk Prediction layer combines lexical signals, PyPI metadata maturity, typosquatting distance, and cross-model hallucination evidence using XGBoost + TreeSHAP.

---

### 2. Architecture & Code Layout

- **`gateway/contracts.py`**: Signal keys passed between Core Guard, Risk Model, and Gateway.
- **`gateway/evaluate.py`**: Collects signals, takes `max(baseline_score, model.score)`, and decides `allow` (< 0.5), `warn` (>= 0.5), or `block` (>= 0.8).
- **`core_guard/checks.py`**: `exists`, `metadata`, `typosquat`, `security` (OSV), `baseline_score`, `baseline_rules`.
- **`risk/config.py`**: Paths, `AI_SUSPICIOUS_AFFIXES`, and the 14 `FEATURE_COLUMNS` (excluding `exists_on_pypi` and `days_since_last_release` so the model learns signals beyond PyPI existence).
- **`risk/features/pipeline.py`**: `extract_features(signals)` — shared identically between training and live gateway scoring.
- **`risk/dataset/builder.py`**: Builds the real 5-group dataset (`hallucinated_missing`, `hallucinated_registered`, `malicious`, `genuine_popular`, `genuine_small`) and splits 70% train / 15% val / 15% locked held-out test (`risk/data/test/held_out.csv`).
- **`risk/dataset/signals.py`**: `build_feature_table(df)` collects gateway signals and caches them in `risk/data/cache/training_signals.sqlite`.
- **`risk/models/xgboost_model.py`**: XGBoost classifier saved as JSON (`risk/saved_models/packguard_xgboost.json`) with built-in TreeSHAP contributions.
- **`risk/models/evaluator.py`**: `ModelEvaluator` compares `Rule: risky if not on PyPI`, `Core Guard Baseline`, and `PackGuard XGBoost` overall and per group at the gateway's `0.8` block threshold.
- **`risk/train.py`**: End-to-end training and held-out evaluation script.
- **`risk/collect_evidence.py`**: Harvests live Gemini/Groq hallucinations + Spracklen dataset and loads `harvested_evidence.csv` into PostgreSQL `evidence`.

---

### 3. Official Held-Out Evaluation (`n = 372`, Seed `42`)

Dataset total: **2,477** real packages (`1,733` train / `372` val / `372` locked held-out test).

| Method | Precision | Recall | F1 | FPR | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Rule: risky if not on PyPI | 1.0000 | 0.9427 | 0.9705 | 0.0000 | 0.9714 |
| Core Guard baseline | 0.9945 | 0.9427 | 0.9679 | 0.0056 | 0.9914 |
| PackGuard XGBoost | 0.9947 | 0.9792 | 0.9869 | 0.0056 | 0.9996 |

On the **`hallucinated_registered`** group (`n = 11`, slopsquatting-style packages that *exist* on PyPI), both the existence rule and Core Guard baseline scored **0.0000 Recall (0/11)** at threshold `0.8`, while **PackGuard XGBoost** achieved **0.6364 Recall (7/11)** with `0.0111` FPR on `genuine_small` and `0.0000` FPR on `genuine_popular`.

Full per-group breakdown and TreeSHAP examples are in `risk/EVALUATION.md`.

---

### 4. Running Locally

```powershell
# Rebuild real dataset splits
python -m risk.dataset.builder

# Train and evaluate on held_out.csv
python -m risk.train

# Run full test suite
pytest -q
```
