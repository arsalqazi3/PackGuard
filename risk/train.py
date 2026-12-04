"""Run with: python -m risk.train (needs requirements-train.txt and internet access)."""
import time

import pandas as pd

from gateway.evaluate import decide
from risk.config import GROUND_TRUTH_DIR, HELD_OUT_PATH, SAVED_MODELS_DIR
from risk.dataset.signals import build_feature_table
from risk.explainability.explainer import RiskExplainer
from risk.models.evaluator import ModelEvaluator
from risk.models.xgboost_model import PackGuardXGBoostModel


def _print_shap_examples(xgb_model: PackGuardXGBoostModel, X_test: pd.DataFrame, y_test: pd.Series, signals_test: list[dict]):
    explainer = RiskExplainer(xgb_model)
    probas = xgb_model.predict_proba(X_test)
    examples = {"TP": None, "FP": None, "FN": None}

    for i, (yt, prob, sig) in enumerate(zip(y_test, probas, signals_test)):
        pred = 1 if decide(float(prob)) == "block" else 0
        if yt == 1 and pred == 1 and examples["TP"] is None:
            examples["TP"] = (i, sig["name"], float(prob))
        elif yt == 0 and pred == 1 and examples["FP"] is None:
            examples["FP"] = (i, sig["name"], float(prob))
        elif yt == 1 and pred == 0 and examples["FN"] is None:
            examples["FN"] = (i, sig["name"], float(prob))
        if all(examples.values()):
            break

    print("\n" + "=" * 70)
    print("TREESHAP EXAMPLE EXPLANATIONS (HELD-OUT TEST SET)")
    print("=" * 70)
    for kind, item in examples.items():
        if item is None:
            print(f"\n[{kind}] None found in held-out test set.")
            continue
        idx, name, prob = item
        row = X_test.iloc[idx].to_dict()
        reasons = explainer.explain_single(row, top_n=3)
        print(f"\n[{kind}] {name} (score={prob:.4f}):")
        for r in reasons:
            print(f"  - {r}")


def run_training_and_evaluation():
    print("=" * 70)
    print("PackGuard AI Risk Prediction - Model Training & Evaluation Pipeline")
    print("=" * 70)

    train_path = GROUND_TRUTH_DIR / "train.csv"
    val_path = GROUND_TRUTH_DIR / "val.csv"
    test_path = HELD_OUT_PATH

    if not train_path.exists() or not test_path.exists():
        print("Real dataset splits not found. Building now...")
        from risk.dataset.builder import build_and_split_dataset
        build_and_split_dataset()

    df_train = pd.read_csv(train_path)
    df_val = pd.read_csv(val_path)
    df_test = pd.read_csv(test_path)

    print(f"\n[1/4] Extracting features for Training Set ({len(df_train)} samples)...")
    t0 = time.time()
    X_train, y_train, _ = build_feature_table(df_train)
    print(f"      Completed in {time.time() - t0:.2f}s ({len(X_train)} kept)")

    print(f"\n[2/4] Extracting features for Validation Set ({len(df_val)} samples)...")
    t0 = time.time()
    X_val, y_val, _ = build_feature_table(df_val)
    print(f"      Completed in {time.time() - t0:.2f}s ({len(X_val)} kept)")

    print("\n[3/4] Training PackGuard XGBoost Classifier...")
    t0 = time.time()
    xgb_model = PackGuardXGBoostModel.train(X_train, y_train, X_val, y_val)
    xgb_model.save()
    print(f"      Model trained and saved in {time.time() - t0:.2f}s")

    print(f"\n[4/4] Evaluating on Locked Held-Out Test Set ({len(df_test)} samples)...")
    evaluator = ModelEvaluator(xgb_model)
    X_test, y_test, signals_test = build_feature_table(df_test)
    comparison_df = evaluator.compare(X_test, y_test, signals_test)
    group_df = evaluator.evaluate_by_group(df_test, X_test, y_test, signals_test)

    print("\n" + "=" * 70)
    print("OFFICIAL FYP-1 HELD-OUT EVALUATION RESULTS")
    print("=" * 70)
    print(comparison_df.to_string(index=False))

    print("\n" + "=" * 70)
    print("PER-GROUP BREAKDOWN (HELD-OUT TEST SET)")
    print("=" * 70)
    print(group_df.to_string(index=False))

    _print_shap_examples(xgb_model, X_test, y_test, signals_test)

    SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)
    results_csv = SAVED_MODELS_DIR / "evaluation_results.csv"
    group_csv = SAVED_MODELS_DIR / "evaluation_by_group.csv"
    comparison_df.to_csv(results_csv, index=False)
    group_df.to_csv(group_csv, index=False)
    print(f"\nResults saved to: {results_csv} and {group_csv}")
    print("=" * 70)


if __name__ == "__main__":
    run_training_and_evaluation()
