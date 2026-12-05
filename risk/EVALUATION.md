# PackGuard AI Layer — Held-Out & Real-World Evaluation Report

**Random Seed:** `42`  
**Block Threshold:** `0.8` (`warn` at `0.5`, same as `gateway/evaluate.py`)  
**Features:** 14 features from `risk/features/pipeline.py` (`exists_on_pypi` and `days_since_last_release` are excluded so the model learns package risk signals rather than repeating PyPI existence).

---

## 1. Dataset Composition & Leakage Prevention

Built from real sources via `risk/dataset/builder.py` (total **1,824** unique normalized packages, split **70% train / 15% validation / 15% locked held-out test**, stratified by `group`):

| Group | Label | Source & Labelling Method | Total | Train (70%) | Val (15%) | Held-Out Test (15%) |
|---|---:|---|---:|---:|---:|---:|
| `genuine_popular` | 0 | Random sample from `core_guard/data/top_packages.txt` | 600 | 420 | 90 | 90 |
| `genuine_small` | 0 | **Unfiltered** random sample of PyPI packages outside top 15,000 (includes new packages and packages without repo links) | 600 | 420 | 90 | 90 |
| `hallucinated_missing` | 1 | Groq-sourced `harvested_evidence.csv` names (11) + disjoint `LLM_AT` prompt-set harvest `hallucinated_missing_labels.csv` (3) not on PyPI | 14 | 10 | 2 | 2 |
| `hallucinated_registered` | 1 | Hand-reviewed hallucinated names currently registered on PyPI (labelled strictly by manual review, with reasons recorded in `dataset_provenance.csv` — **no** age, release, description, or repo rules) | 10 | 6 | 2 | 2 |
| `malicious` | 1 | OSSF `MAL-` PyPI advisories (`ossf/malicious-packages`) | 600 | 420 | 90 | 90 |
| **Total** | | | **1,824** | **1,276** | **274** | **274** |

Held-out test set is locked at `risk/data/test/held_out.csv`.

### Evidence Rebuild & Leakage-Prevention Choice
- **Spracklen removal:** `false_positive_packages.csv` (Spracklen et al.'s exclusion list, not hallucinated names) was removed from `risk/collect_evidence.py`, and neither the GitHub repo nor Zenodo record `14676377` contains the actual hallucinated package names. Spracklen is cited only as a statistic.
- **Clean `harvested_evidence.csv` review:** `extract_packages_from_text()` was rewritten to read only `pip install` commands and explicit `requirements.txt` blocks, check `stdlib` before PEP 503 normalization, and drop import aliases, stopwords, and code artifacts. Rebuilding produced **19 rows / 17 unique verified non-PyPI names**:
  - Invented / internal names (9): `tckimlik`, `stripe-async`, `rpc-transport`, `notebookutils`, `functional-utils`, `arabic-transliterate`, `scout-agent`, `flask-securityheaders`, `cxx-demangle`.
  - Close hallucinated variants of real PyPI packages (8): `stdnum` (`python-stdnum`), `speech-recognition` (`SpeechRecognition`), `rest-framework-gis` (`djangorestframework-gis`), `aws-cdk` (`aws-cdk-lib`), `bidi` (`python-bidi`), `pycrfsuite` (`python-crfsuite`), `django-filters` (`django-filter`), `opentelemetry` (`opentelemetry-api`/`sdk`).
- **Leakage prevention (provider + prompt-set separation):** `hallucinated_missing` labels use only Groq rows from `harvested_evidence.csv` plus the disjoint `LLM_AT` harvest (`risk/data/raw/hallucinated_missing_labels.csv`: `grpc-status-details`, `unidecode-pure`, `uwashington-edu`), keeping Gemini-sourced `harvested_evidence.csv` rows independent. `docker-compose.yml` now includes a one-shot `evidence-loader` service (`python -m risk.collect_evidence --load-csv`), which also excludes `held_out.csv`.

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

## 3. Overall Held-Out Test Results (`n = 274`, threshold `0.8`)

| Method | Precision | Recall | F1 | FPR | ROC-AUC |
|---|---:|---:|---:|---:|---:|
| Rule: risky if not on PyPI | 1.0000 | 0.9787 | 0.9892 | 0.0000 | 0.9894 |
| Core Guard baseline | 1.0000 | 0.9787 | 0.9892 | 0.0000 | 0.9978 |
| PackGuard XGBoost | 1.0000 | 0.9787 | 0.9892 | 0.0000 | 0.9952 |

Saved to `risk/saved_models/evaluation_results.csv`.

---

## 4. Per-Group Held-Out Results (`n = 274`)

| Group | Label | Count | Rule (not on PyPI) | Core Guard Baseline | PackGuard XGBoost |
|---|---:|---:|---:|---:|---:|
| `genuine_popular` (FPR) | 0 | 90 | 0.0000 | 0.0000 | 0.0000 |
| `genuine_small` (FPR) | 0 | 90 | 0.0000 | 0.0000 | 0.0000 |
| `hallucinated_missing` (Recall) | 1 | 2 | 1.0000 | 1.0000 | 1.0000 |
| `hallucinated_registered` (Recall) | 1 | 2 | 0.0000 | 0.0000 | 0.0000 |
| `malicious` (Recall) | 1 | 90 | 1.0000 | 1.0000 | 1.0000 |

Saved to `risk/saved_models/evaluation_by_group.csv`.

---

## 5. Real-World False-Positive Check (`n = 150`, ranked 5,001–15,000, seed `42`)

Evaluated 150 random genuine PyPI packages ranked 5,001–15,000 from `top_pypi_packages.json` (excluding training names) through `gateway.evaluate.evaluate()`.  
**NFR-005 Target:** model alone blocks `<= 1%` and warns `<= 3%`.

| Layer | Allow | Warn | Block | Target Status |
|---|---:|---:|---:|---|
| **PackGuard XGBoost (model alone)** | 144 (96.00%) | **2 (1.33%)** | **4 (2.67%)** | **FAIL** (`block 2.67% > 1%` target; `warn <= 3%` passes) |
| **Core Guard baseline (alone)** | 150 (100.00%) | 0 (0.00%) | 0 (0.00%) | — |
| **Final gateway decision** | 144 (96.00%) | 2 (1.33%) | 4 (2.67%) | — |

- **Blocked by model (4):** `frisky` (`0.8896`), `cortex-code-agent-sdk` (`0.9720`), `mistralai-vibe-harness` (`0.9733`), `test-xhd-wallet-api` (`0.9167`).
- **Warned by model (2):** `dinkster-token-verifier` (`0.6856`), `sgl-fa3` (`0.5733`).

Saved to `risk/saved_models/real_world_check.csv`.

---

## 6. TreeSHAP Example Explanations (Held-Out Test Set)

1. **True Positive (`voltswannts`, score = `0.9977`):**
   - `package age is 0.0 days (SHAP impact: +3.80)`
   - `release count is 0.0 (SHAP impact: +1.09)`
   - `description length is 0.0 (SHAP impact: +0.75)`

2. **False Positive:** None found in held-out test set (`0/180`).

3. **False Negative (`django-rest-framework`, score = `0.0085`):**
   - `name randomness (entropy) is 3.7849 (SHAP impact: +0.67)`
   - `similarity to the closest popular package is 95% (SHAP impact: +0.58)`
   - `description length is 0.0 (SHAP impact: +0.50)`

---

## 7. Honest Limitations & Notes

- **NFR-005 real-world block rate (`2.67%`):** Removing the 579 Spracklen rows reduced positives from 1,210 to 624 against 1,200 negatives, increasing `scale_pos_weight` (~1.92) and pushing newer packages with `description_length == 0` (86–264 days old) above the `0.8` block threshold. Expanding `hallucinated_missing` with a larger clean LLM harvest and calibrating probabilities/thresholding on validation data is needed for FYP-II.
- **Registered slopsquats (`hallucinated_registered`):** Only **10** verified registered hallucinated names exist (`6` train / `2` val / `2` held-out), and offline evaluation ran with `DATABASE_URL` unset (PostgreSQL / Docker Desktop was not running), so `is_in_evidence_table` and `evidence_model_frequency` were `0` during this run.
- **Malicious packages:** Most `ossf/malicious-packages` `MAL-` PyPI packages have already been removed from PyPI (`exists_on_pypi == False`), so all three methods achieve `1.0000` recall on that group.
