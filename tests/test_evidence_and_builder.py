import pandas as pd

from risk.collect_evidence import extract_packages_from_text
from risk.config import GROUND_TRUTH_DIR, HELD_OUT_PATH


def test_extractor_drops_imports_stdlib_aliases_and_keywords():
    sample = """
Here is an example:
```python
from __future__ import annotations
import cv2
import yaml
from dateutil import parser
import commands
```
Install dependencies with:
```bash
pip install cv2 yaml dateutil __future__ and from needed- flask-securityheaders stripe-async==1.0
```
"""
    found = extract_packages_from_text(sample)
    assert "flask-securityheaders" in found
    assert "stripe-async" in found
    for dropped in ("cv2", "yaml", "dateutil", "-future-", "future", "commands", "and", "from", "needed-", "annotations"):
        assert dropped not in found


def test_extractor_reads_requirements_blocks():
    sample = """
Add these to `requirements.txt`:
```text
requests>=2.31.0
tckimlik==0.1.0
cv2
```
"""
    found = extract_packages_from_text(sample)
    assert "requests" in found
    assert "tckimlik" in found
    assert "cv2" not in found


def test_dataset_splits_have_no_overlap_and_expected_groups():
    train_df = pd.read_csv(GROUND_TRUTH_DIR / "train.csv")
    val_df = pd.read_csv(GROUND_TRUTH_DIR / "val.csv")
    test_df = pd.read_csv(HELD_OUT_PATH)

    train_names = set(train_df["package_name"])
    val_names = set(val_df["package_name"])
    test_names = set(test_df["package_name"])

    assert not (train_names & val_names)
    assert not (train_names & test_names)
    assert not (val_names & test_names)

    expected_groups = {
        "genuine_popular",
        "genuine_small",
        "hallucinated_missing",
        "hallucinated_registered",
        "malicious",
    }
    assert set(train_df["group"]) == expected_groups
    assert set(val_df["group"]) <= expected_groups
    assert set(test_df["group"]) <= expected_groups
    assert len(train_df) > len(val_df) > 0
    assert len(test_df) > 0
