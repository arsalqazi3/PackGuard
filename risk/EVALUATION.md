# PackGuard AI Layer — Held-Out & Real-World Evaluation Report

**Random Seed:** `42`  
**Block Threshold:** `0.8` (`warn` at `0.5`, same as `gateway/evaluate.py`)  
**Features:** 14 features from `risk/features/pipeline.py` (`exists_on_pypi` and `days_since_last_release` are excluded so the model learns package risk signals rather than repeating PyPI existence).

---

## 1. Dataset Composition

Built from real sources via `risk/dataset/builder.py` (total **2,410** unique normalized packages, split **70% train / 15% validation / 15% locked held-out test**, stratified by `group`):

| Group | Label | Source & Labelling Method | Total | Train (70%) | Val (15%) | Held-Out Test (15%) |
|---|---:|---|---:|---:|---:|---:|
| `genuine_popular` | 0 | Random sample from `core_guard/data/top_packages.txt` | 600 | 420 | 90 | 90 |
| `genuine_small` | 0 | **Unfiltered** random sample of PyPI packages outside top 15,000 (includes new packages and packages without repo links) | 600 | 420 | 90 | 90 |
| `hallucinated_missing` | 1 | Spracklen et al. + Gemini/Groq names not on PyPI | 600 | 420 | 90 | 90 |
| `hallucinated_registered` | 1 | Hand-reviewed hallucinated names currently registered on PyPI (labelled strictly by manual review, with reasons recorded in `dataset_provenance.csv` — **no** age, release, description, or repo rules) | 10 | 7 | 1 | 2 |
| `malicious` | 1 | OSSF `MAL-` PyPI advisories (`ossf/malicious-packages`) | 600 | 420 | 90 | 90 |
| **Total** | | | **2,410** | **1,687** | **361** | **362** |

Held-out test set is locked at `risk/data/test/held_out.csv`.

---

## 2. Commands to Reproduce

```powershell
# 1. Build real dataset splits (requires raw sources in risk/data/raw/)
python -m risk.dataset.builder

# 2. Extract live gateway signals, train XGBoost, and evaluate once on held_out.csv
python -m risk.train

# 3. Run real-world false-positive check (150 genuine packages ranked 5,001-15,000)
python -m risk.evaluate_real_world
```

---

## 3. Overall Held-Out Test Results (`n = 362`, threshold `0.8`)

| Method | Precision | Recall | F1 | FPR | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Rule: risky if not on PyPI | 1.0000 | 0.9890 | 0.9945 | 0.0000 | 0.9945 |
| Core Guard baseline | 1.0000 | 0.9890 | 0.9945 | 0.0000 | 0.9977 |
| PackGuard XGBoost | 0.9945 | 0.9890 | 0.9917 | 0.0056 | 0.9954 |

Saved to `risk/saved_models/evaluation_results.csv`.

---

## 4. Per-Group Held-Out Results (`n = 362`)

| Group | Label | Count | Rule (not on PyPI) | Core Guard Baseline | PackGuard XGBoost |
|---|---:|---:|---:|---:|---:|
| `genuine_popular` (FPR) | 0 | 90 | 0.0000 | 0.0000 | 0.0000 |
| `genuine_small` (FPR) | 0 | 90 | 0.0000 | 0.0000 | 0.0111 |
| `hallucinated_missing` (Recall) | 1 | 90 | 1.0000 | 1.0000 | 1.0000 |
| `hallucinated_registered` (Recall) | 1 | 2 | 0.0000 | 0.0000 | 0.0000 |
| `malicious` (Recall) | 1 | 90 | 1.0000 | 1.0000 | 1.0000 |

Saved to `risk/saved_models/evaluation_by_group.csv`.

---

## 5. Real-World False-Positive Check (`n = 150`, ranked 5,001–15,000, seed `42`)

Evaluated 150 random genuine PyPI packages ranked 5,001–15,000 from `top_pypi_packages.json` (excluding training names) through `gateway.evaluate.evaluate()`.  
**NFR-005 Target:** model alone blocks `<= 1%` and warns `<= 3%`.

| Layer | Allow | Warn | Block | Target Status |
|---|---:|---:|---:|---|
| **PackGuard XGBoost (model alone)** | 148 (98.67%) | **2 (1.33%)** | **0 (0.00%)** | **PASS** (`<= 1%` block, `<= 3%` warn) |
| **Core Guard baseline (alone)** | 149 (99.33%) | 1 (0.67%) | 0 (0.00%) | — |
| **Final gateway decision** | 147 (98.00%) | 3 (2.00%) | 0 (0.00%) | — |

- **Blocked by model:** None (`0` packages).
- **Warned by model (2):** `connectrpc-otel` (`0.6352`), `otel-instrumentation-nats` (`0.7278`).

Saved to `risk/saved_models/real_world_check.csv`.

---

## 6. TreeSHAP Example Explanations (Held-Out Test Set)

1. **True Positive (`tpsupercraftmc`, score = `0.9982`):**
   - `package age is 0.0 days (SHAP impact: +3.29)`
   - `release count is 0.0 (SHAP impact: +1.55)`
   - `description length is 0.0 (SHAP impact: +1.22)`

2. **False Positive (`alamatic`, score = `0.9973`):**
   - `package age is 0.0 days (SHAP impact: +2.97)`
   - `release count is 0.0 (SHAP impact: +1.49)`
   - `description length is 0.0 (SHAP impact: +1.45)`

3. **False Negative (`wechat-api`, score = `0.0009`):**
   - `similarity to the closest popular package is 70% (SHAP impact: +0.31)`
   - `no source repository linked (SHAP impact: +0.24)`

---

## 7. Honest Limitations & Data Leakage Notes

- **Registered slopsquats (`hallucinated_registered`):** After removing artificial metadata rules and hand-reviewing candidates, only **10** verified registered hallucinated names remained (**7** train / **1** val / **2** held-out). With `n = 7` training examples and `DATABASE_URL` unset during offline evaluation (`is_in_evidence_table = 0`), XGBoost does not beat the Core Guard baseline on `hallucinated_registered` (`0/2` recall in held-out). The PostgreSQL `evidence` table was meant to catch these names, but it is not yet usable: `docker-compose.yml` never loads it, the saved model has no splits on either evidence feature because both were 0 in all training data, and the collector imported Spracklen's `false_positive_packages.csv` (their exclusion list, which includes popular genuine packages) and kept many real import names (e.g. `cv2`, `yaml`, `dateutil`) from the Gemini/Groq runs. The collector must be fixed and the table rebuilt before evidence can be counted as a detection signal.
- **Malicious packages:** Most `ossf/malicious-packages` `MAL-` PyPI packages have already been removed from PyPI (`exists_on_pypi == False`), so all three methods achieve `1.0000` recall on that group.
- **Held-out names in evidence CSV:** **102** names in `risk/data/test/held_out.csv` also appear in `risk/data/harvested_evidence.csv`. Offline training and evaluation ran with `DATABASE_URL` unset so the evidence table was not queried and did not leak into the results above. Any evaluation that connects to PostgreSQL must exclude held-out names (which `risk/collect_evidence.py --load-csv` already enforces).
