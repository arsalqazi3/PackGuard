# PackGuard AI Layer — Held-Out Evaluation Report

**Random Seed:** `42`  
**Block Threshold:** `0.8` (same as `gateway/evaluate.py`)  
**Features:** 14 features from `risk/features/pipeline.py` (`exists_on_pypi` and `days_since_last_release` are excluded so the model learns package risk signals rather than repeating PyPI existence).

---

## 1. Dataset Composition

Built from real sources via `risk/dataset/builder.py` (total **2,477** unique normalized packages, split **70% train / 15% validation / 15% locked held-out test**, stratified by `group`):

| Group | Label | Source | Total | Train (70%) | Val (15%) | Held-Out Test (15%) |
|---|---:|---|---:|---:|---:|---:|
| `genuine_popular` | 0 | Sample from `core_guard/data/top_packages.txt` | 600 | 420 | 90 | 90 |
| `genuine_small` | 0 | Verified PyPI packages outside top 15,000, >= 1 year old with repo link | 600 | 420 | 90 | 90 |
| `hallucinated_missing` | 1 | Spracklen et al. + Gemini/Groq names not on PyPI | 600 | 419 | 90 | 91 |
| `hallucinated_registered` | 1 | Reviewed hallucinated names currently registered on PyPI | 77 | 54 | 12 | 11 |
| `malicious` | 1 | OSSF `MAL-` PyPI advisories (`ossf/malicious-packages`) | 600 | 420 | 90 | 90 |
| **Total** | | | **2,477** | **1,733** | **372** | **372** |

Held-out test set is locked at `risk/data/test/held_out.csv`.

---

## 2. Commands to Reproduce

```powershell
# 1. Build real dataset splits (requires raw sources in risk/data/raw/)
python -m risk.dataset.builder

# 2. Extract live gateway signals, train XGBoost, and evaluate once on held_out.csv
python -m risk.train
```

---

## 3. Overall Held-Out Test Results (`n = 372`, threshold `0.8`)

| Method | Precision | Recall | F1 | FPR | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Rule: risky if not on PyPI | 1.0000 | 0.9427 | 0.9705 | 0.0000 | 0.9714 |
| Core Guard baseline | 0.9945 | 0.9427 | 0.9679 | 0.0056 | 0.9914 |
| PackGuard XGBoost | 0.9947 | 0.9792 | 0.9869 | 0.0056 | 0.9996 |

Saved to `risk/saved_models/evaluation_results.csv`.

---

## 4. Per-Group Held-Out Results (`n = 372`)

| Group | Label | Count | Rule (not on PyPI) | Core Guard Baseline | PackGuard XGBoost |
|---|---:|---:|---:|---:|---:|
| `genuine_popular` (FPR) | 0 | 90 | 0.0000 | 0.0111 | 0.0000 |
| `genuine_small` (FPR) | 0 | 90 | 0.0000 | 0.0000 | 0.0111 |
| `hallucinated_missing` (Recall) | 1 | 91 | 1.0000 | 1.0000 | 1.0000 |
| `hallucinated_registered` (Recall) | 1 | 11 | 0.0000 | 0.0000 | 0.6364 |
| `malicious` (Recall) | 1 | 90 | 1.0000 | 1.0000 | 1.0000 |

Saved to `risk/saved_models/evaluation_by_group.csv`.

### Key Finding
The gateway already blocks missing PyPI packages, so the hard cases are **`hallucinated_registered`** (names hallucinated by LLMs that actually exist on PyPI). Both the PyPI-existence rule and the Core Guard baseline at threshold `0.8` scored **0.0000 Recall (0/11)** on `hallucinated_registered`, whereas **PackGuard XGBoost** caught **7/11 (0.6364 Recall)** while keeping `genuine_small` FPR at **0.0111 (1/90)** and `genuine_popular` FPR at **0.0000 (0/90)**.

---

## 5. TreeSHAP Example Explanations (Held-Out Test Set)

1. **True Positive (`036`, score = `0.9997`):**
   - `package age is 0.0 days (SHAP impact: +3.07)`
   - `no source repository linked (SHAP impact: +1.78)`
   - `release count is 0.0 (SHAP impact: +1.32)`

2. **False Positive (`rocher`, score = `0.8284`):**
   - `edit distance to the closest popular package is 2 (SHAP impact: +0.73)`
   - `similarity to the closest popular package is 66.6667% (SHAP impact: +0.68)`
   - `name length is 6.0 (SHAP impact: +0.65)`

3. **False Negative (`websocket`, score = `0.7553` — flagged in warn band `>= 0.5`, below `0.8` block threshold):**
   - `no source repository linked (SHAP impact: +3.85)`
   - `description length is 7.0 (SHAP impact: +0.95)`
   - `edit distance to the closest popular package is 1 (SHAP impact: +0.75)`

---

## 6. Notes & Limitations

- `hallucinated_registered` has **77** reviewed packages total (**11** in the held-out test set), because genuine slopsquats that remain registered on PyPI are relatively rare after filtering out established popular packages.
- Most `ossf/malicious-packages` `MAL-` PyPI packages have already been taken down from PyPI (`exists_on_pypi == False`), so all three methods achieve 1.0000 recall on that group.
- Offline training/evaluation ran with `DATABASE_URL` unset (`is_in_evidence_table = 0`, `evidence_model_frequency = 0`), so the model's held-out performance does not rely on the Postgres evidence table. `risk/collect_evidence.py` points `HELD_OUT_PATH` to `risk/data/test/held_out.csv` to prevent held-out names from entering the evidence table in future runs.
