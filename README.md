# PackGuard

PackGuard is an install time security gateway for Python packages. You point pip at PackGuard as its package index. Every package request is checked first, and only safe packages are passed through to PyPI. Risky ones are blocked before anything is downloaded.

FYP-I scope: Core Guard (the gateway and its checks) and a first version of AI Risk Prediction.

## Folders and owners

| Folder | What it is | Owner |
|---|---|---|
| `gateway/` | FastAPI app that pip talks to | Arslan |
| `core_guard/` | Package checks (exists, typosquat, metadata, security, baseline score) | Asad |
| `risk/` | AI risk model (evidence collection, dataset, features, XGBoost) | Ammar |
| `db/` | Postgres schema | Arslan |
| `docs/` | Threat model and project notes | Arslan |
| `tests/` | Pytest tests | Everyone |

## Run locally

Needs Python 3.13.

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn gateway.main:app --port 8000
```

## Run with Docker

```bash
cp .env.example .env             # then fill in the values
docker compose up --build
```

The database tables are created from `db/schema.sql` the first time the db container starts.

## Test with pip

With the gateway running on port 8000, use a separate venv:

```bash
pip install --no-cache-dir --index-url http://localhost:8000/simple six            # installs
pip install --no-cache-dir --index-url http://localhost:8000/simple evil-test-pkg  # blocked
```

## Run tests

```bash
pytest -q
```

The database tests are skipped unless `TEST_DATABASE_URL` points at a throwaway Postgres. CI starts one for you. The tests empty its tables, so never point it at a real database.

## How the gateway decides

For every package the gateway runs the Core Guard checks (`exists`, `metadata`, `typosquat`, `security`), looks up AI hallucination evidence in the `evidence` table, and then takes the higher of `baseline_score` and the AI model score. A check that is not written yet is skipped and listed in `signals["not_implemented"]`, so each person can finish their part without breaking the gateway. The signal keys are listed in `gateway/contracts.py`.

Core Guard uses the PyPI JSON API, OSV (which includes the OpenSSF malicious-packages data) and the top 5000 PyPI packages in `core_guard/data/top_packages.txt`. Refresh that list with `python -m core_guard.update_top_packages`.

PyPI lookups are cached in the `packages` table for `PACKAGE_CACHE_TTL_HOURS` (default 24). Every decision is saved in the `decisions` table. Without `DATABASE_URL` the gateway still works and only logs decisions.

The `/simple/` responses also carry `X-PackGuard-Decision` and `X-PackGuard-Score` headers. See `docs/threat-model.md` for what PackGuard does and does not protect against.

## The AI risk model

The gateway loads the model from `risk/saved_models/packguard_xgboost.json`. Features are built from the gateway's signals by `risk/features/pipeline.py`, for both training and live scoring, so the two always match. `risk.model.score()` returns only a number and the gateway decides what it means, using the thresholds above.

The saved model was trained on a dataset built from real sources (PR #4). On the locked held-out set it reached F1 0.992 against 0.995 for the Core Guard baseline, so it does not beat the rules yet. Both evidence features were 0 in all training data, so the model makes no use of the hallucination evidence table; see `risk/EVALUATION.md`.

To train again, which needs internet access and takes a while:

```bash
pip install -r requirements-train.txt
python -m risk.train
```

Signals are cached in `risk/data/cache/` (git ignored), so a rerun only fetches what is missing. To try the full logic on any package, run `python cli_demo.py requests reqeusts`.

## The /evaluate contract

Request:

```json
{"name": "requests", "version": "2.32.0"}
```

`version` is optional.

Response:

```json
{"decision": "allow", "score": 0.0, "reasons": [], "signals": {}}
```

- `decision` is `allow`, `warn` or `block`
- `score` is between 0 and 1, where 1 means risky
- `reasons` is a list of short human readable reasons
- `signals` is the raw data from the checks

Thresholds come from `WARN_THRESHOLD` (default 0.5) and `BLOCK_THRESHOLD` (default 0.8).

## Team rules

- Work on your own branch, never push straight to main.
- Open a PR and merge only when CI passes.
- Never commit `.env` or any API key. This repo is public.
- Never commit personal data (phone numbers, emails, CGPAs, student IDs) or documents such as proposals and reports.
- Never train on the held-out test set in `risk/data/test/`, and never use it for the evidence table.

## Personal data check

`tools/check_personal_data.py` warns about phone numbers, emails, student IDs, CGPAs, CNIC numbers, API keys, `.env` files and Word, PowerPoint, Excel or PDF files. It opens Word, PowerPoint and Excel files and reads their text and author details too. Found values are masked in the output.

It runs automatically on every push to any branch (the "Personal data check" workflow). You can also run it yourself:

```bash
python tools/check_personal_data.py            # all tracked files
python tools/check_personal_data.py --staged   # files staged for your next commit
python tools/check_personal_data.py --history  # every commit on every branch
```

To run it before every commit in your own clone, install the hook once with `pip install pre-commit` and `pre-commit install`. If a match is a false positive, add the file's path to `.personal-data-allowlist`.
