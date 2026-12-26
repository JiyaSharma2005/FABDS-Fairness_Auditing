import numpy as np
import pandas as pd
from services.dataset_processor import parse_csv, preprocess, get_preview
from services.model_loader import load_onnx_model, predict_onnx
from services.performance_evaluator import evaluate_performance
from services.fairness_engine import evaluate_fairness, generate_bias_findings
from pathlib import Path

print("=== Testing Full Audit Pipeline ===")

# 1. Load dataset
df = parse_csv(Path("sample_data/sample_dataset.csv"))
print(f"Dataset loaded: {df.shape}")

# 2. Preview
preview = get_preview(df)
print(f"Shape: {preview['shape']}")
print(f"Numerical cols: {preview['numerical_cols']}")
print(f"Categorical cols: {preview['categorical_cols']}")
print(f"Missing values: {preview['missing_values']}")

# 3. Preprocess
X, y_true, sensitive_df = preprocess(df, "loan_approved", ["gender", "age_group", "income_category"])
print(f"Features shape: {X.shape}, y_true: {y_true.shape}")
print(f"Feature columns: {list(X.columns)}")

# 4. Load ONNX model
model_info = load_onnx_model(Path("sample_data/sample_model.onnx"))
print(f"ONNX inputs: {model_info['input_names']}")
print(f"ONNX input shapes: {model_info['input_shapes']}")

# 5. Predict
y_pred, y_prob = predict_onnx(model_info, X)
print(f"Predictions: {np.sum(y_pred==1)} approved, {np.sum(y_pred==0)} denied")
if y_prob is not None:
    print(f"Probabilities available: min={y_prob.min():.3f}, max={y_prob.max():.3f}")

# 6. Performance
perf = evaluate_performance(y_true.to_numpy(), y_pred, y_prob)
print(f"\n--- Performance Metrics ---")
print(f"Accuracy:  {perf['accuracy']:.4f}")
print(f"Precision: {perf['precision']:.4f}")
print(f"Recall:    {perf['recall']:.4f}")
print(f"F1 Score:  {perf['f1_score']:.4f}")
print(f"ROC AUC:   {perf.get('roc_auc', 'N/A')}")
print(f"Confusion Matrix: {perf['confusion_matrix']}")

# 7. Fairness
print(f"\n--- Fairness Metrics ---")
fairness = evaluate_fairness(y_true.to_numpy(), y_pred, sensitive_df, ["gender", "age_group", "income_category"])
for attr, scalars in fairness["fairness_metrics"].items():
    print(f"\n[{attr}]")
    for metric, val in scalars.items():
        print(f"  {metric}: {val}")

# Group metrics
print("\n--- Group Metrics ---")
for attr, groups in fairness["group_metrics"].items():
    print(f"\n[{attr}]")
    for grp, gm in groups.items():
        print(f"  {grp}: count={gm['count']}, sel_rate={gm['selection_rate']}, tpr={gm['tpr']}, fpr={gm['fpr']}, fnr={gm['fnr']}")

# 8. Findings
print("\n--- Bias Findings ---")
findings = generate_bias_findings(fairness)
print(f"Total findings: {len(findings)}")
for f in findings:
    print(f"  [{f['severity'].upper()}] {f['metric']} ({f['attribute']}): value={f['value']}")

print("\n=== Pipeline Test PASSED ===")
