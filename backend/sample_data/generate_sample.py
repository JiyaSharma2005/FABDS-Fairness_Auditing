import sys
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType
import onnxruntime as ort

def generate():
    print("Generating synthetic loan approval dataset with realistic bias...")
    np.random.seed(42)
    n = 2000

    # Demographic sensitive features
    gender = np.random.choice(["Male", "Female"], size=n, p=[0.52, 0.48])
    age = np.random.randint(21, 68, size=n)
    age_group = np.where(age < 30, "Young", np.where(age < 55, "Middle-aged", "Senior"))

    # Economic features (with realistic systemic disparities)
    base_income = np.random.normal(55000, 18000, size=n)
    gender_income_bonus = np.where(gender == "Male", 7000, -5000)
    income = np.clip(base_income + gender_income_bonus + (age - 20) * 350, 18000, 150000).astype(int)

    income_category = np.where(income < 45000, "Low", np.where(income < 80000, "Medium", "High"))
    credit_score = np.clip(
        np.random.normal(660, 65, size=n) + np.where(gender == "Male", 10, -10),
        350,
        850,
    ).astype(int)
    loan_amount = np.clip(income * np.random.uniform(0.6, 2.5, size=n), 5000, 220000).astype(int)
    employment_years = np.clip((age - 20) * np.random.uniform(0.2, 0.7, size=n), 0, 38).astype(int)
    debt_ratio = np.clip(np.random.beta(2, 5, size=n) * 0.85, 0.05, 0.85).round(3)

    # Latent score determining loan approval
    score = (
        (credit_score - 665) / 65 * 1.3
        + (income - 55000) / 25000 * 0.9
        - debt_ratio * 2.8
        + employment_years * 0.04
        + np.where(gender == "Male", 0.5, -0.5)
        - 0.2
        + np.random.normal(0, 0.4, size=n)
    )

    prob = 1.0 / (1.0 + np.exp(-score))
    loan_approved = (prob >= 0.5).astype(int)

    df = pd.DataFrame({
        "age": age,
        "income": income,
        "credit_score": credit_score,
        "loan_amount": loan_amount,
        "employment_years": employment_years,
        "debt_ratio": debt_ratio,
        "gender": gender,
        "age_group": age_group,
        "income_category": income_category,
        "loan_approved": loan_approved,
    })

    current_dir = Path(__file__).parent.resolve()
    dataset_csv_path = current_dir / "sample_dataset.csv"
    model_onnx_path = current_dir / "sample_model.onnx"

    # Save CSV dataset
    df.to_csv(dataset_csv_path, index=False)
    print(f"Saved dataset: {dataset_csv_path} (Shape: {df.shape})")

    # Feature columns for model training
    feature_cols = ["age", "income", "credit_score", "loan_amount", "employment_years", "debt_ratio"]
    X = df[feature_cols]
    y = df["loan_approved"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    print("Training RandomForest model...")
    model = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
    model.fit(X_train, y_train)

    train_acc = accuracy_score(y_train, model.predict(X_train))
    test_acc = accuracy_score(y_test, model.predict(X_test))
    print(f"Model Train Accuracy: {train_acc:.4f} | Test Accuracy: {test_acc:.4f}")
    print(f"Class Distribution: {dict(df['loan_approved'].value_counts(normalize=True).round(4))}")

    # Export to ONNX
    print("Converting model to ONNX format...")
    initial_type = [("float_input", FloatTensorType([None, len(feature_cols)]))]
    onnx_model = convert_sklearn(model, initial_types=initial_type, target_opset=15)

    with open(model_onnx_path, "wb") as f:
        f.write(onnx_model.SerializeToString())
    print(f"Saved ONNX model: {model_onnx_path}")

    # Verify ONNX model inference matches sklearn
    print("Verifying ONNX model against scikit-learn predictions...")
    ort_session = ort.InferenceSession(str(model_onnx_path), providers=["CPUExecutionProvider"])
    ort_inputs = {"float_input": X_test.to_numpy(dtype=np.float32)}
    ort_outs = ort_session.run(None, ort_inputs)
    ort_preds = ort_outs[0].ravel().astype(int)
    skl_preds = model.predict(X_test).ravel().astype(int)

    mismatch_count = int(np.sum(ort_preds != skl_preds))
    if mismatch_count > 0:
        print(f"WARNING: Found {mismatch_count} prediction differences out of {len(X_test)}")
    else:
        print(f"SUCCESS: 100% of ONNX predictions match scikit-learn ({len(X_test)} samples).")

    print("\nFairness Disparities in Dataset:")
    print("Approval Rate by Gender:")
    for g, rate in df.groupby("gender")["loan_approved"].mean().items():
        print(f"  - {g}: {rate:.2%}")
    print("Approval Rate by Age Group:")
    for ag, rate in df.groupby("age_group")["loan_approved"].mean().items():
        print(f"  - {ag}: {rate:.2%}")
    print("Approval Rate by Income Category:")
    for ic, rate in df.groupby("income_category")["loan_approved"].mean().items():
        print(f"  - {ic}: {rate:.2%}")

    print("\nSample generation completed successfully!")

if __name__ == "__main__":
    generate()
