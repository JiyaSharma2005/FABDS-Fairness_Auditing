from pathlib import Path
from typing import Any, Optional
import numpy as np
import pandas as pd
from fastapi import HTTPException

def parse_csv(file_path: Path | str) -> pd.DataFrame:
    """Read CSV file with fallback encodings."""
    path = Path(file_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"Dataset file not found: {path.name}")
    
    encodings = ["utf-8", "latin1", "iso-8859-1", "cp1252"]
    last_err = None

    for enc in encodings:
        try:
            df = pd.read_csv(path, encoding=enc)
            # Strip whitespace from column names
            df.columns = [str(c).strip() for c in df.columns]
            return df
        except Exception as e:
            last_err = e

    raise HTTPException(
        status_code=400,
        detail=f"Could not read CSV file {path.name}: {str(last_err)}",
    )

def get_preview(df: pd.DataFrame) -> dict[str, Any]:
    """Generate preview dictionary with clean JSON-serializable types."""
    # First 10 rows with NaN / Inf replaced by None
    preview_df = df.head(10).replace({np.nan: None, np.inf: None, -np.inf: None})
    preview_rows = preview_df.to_dict(orient="records")

    # Column dtypes
    dtypes = {col: str(dtype) for col, dtype in df.dtypes.items()}

    # Missing values per column
    missing_values = {col: int(count) for col, count in df.isnull().sum().items()}

    # Numerical and categorical column lists
    numerical_cols = list(df.select_dtypes(include=[np.number]).columns)
    categorical_cols = list(df.select_dtypes(exclude=[np.number]).columns)

    # Total missing values count (scalar, for frontend display)
    total_missing = int(sum(missing_values.values()))

    # column_types dict: map each column to 'numerical' or 'categorical'
    column_types = {col: ("numerical" if col in numerical_cols else "categorical") for col in df.columns}

    return {
        # Backend canonical fields
        "columns": list(df.columns),
        "dtypes": dtypes,
        "shape": [int(df.shape[0]), int(df.shape[1])],
        "preview_rows": preview_rows,
        "missing_values": missing_values,
        "numerical_cols": numerical_cols,
        "categorical_cols": categorical_cols,
        # Frontend-compatible aliases
        "row_count": int(df.shape[0]),
        "column_count": int(df.shape[1]),
        "missing_values_count": total_missing,
        "column_types": column_types,
    }

def validate_columns(df: pd.DataFrame, target_col: str, sensitive_attrs: list[str]) -> list[str]:
    """Validate that target and sensitive columns exist and are structurally valid."""
    errors = []
    columns_set = set(df.columns)

    if not target_col:
        errors.append("Target column must be specified.")
    elif target_col not in columns_set:
        errors.append(f"Target column '{target_col}' not found in dataset columns: {list(df.columns)}")
    else:
        unique_targets = df[target_col].dropna().unique()
        if len(unique_targets) < 2:
            errors.append(f"Target column '{target_col}' has only {len(unique_targets)} unique value(s). Binary classification requires at least 2 distinct classes.")

    if not sensitive_attrs:
        errors.append("At least one sensitive attribute must be selected.")
    else:
        for attr in sensitive_attrs:
            if attr not in columns_set:
                errors.append(f"Sensitive attribute '{attr}' not found in dataset columns.")
            else:
                unique_vals = df[attr].dropna().unique()
                if len(unique_vals) < 2:
                    errors.append(f"Sensitive attribute '{attr}' contains only 1 unique group value. At least 2 groups are required for fairness comparison.")
                if len(unique_vals) == len(df) and len(df) > 10:
                    errors.append(f"Sensitive attribute '{attr}' appears to be a unique ID column rather than a demographic or grouping category.")

    if target_col in sensitive_attrs:
        errors.append(f"Target column '{target_col}' cannot also be specified as a sensitive attribute.")

    return errors

def preprocess(
    df: pd.DataFrame,
    target_col: str,
    sensitive_attrs: list[str],
    favorable_outcome: Any = "1",
) -> tuple[pd.DataFrame, pd.Series, pd.DataFrame]:
    """
    Preprocess dataset for auditing:
    - Drops rows where target or sensitive attributes are null
    - Extracts binary target series y (1 = favorable, 0 = unfavorable)
    - Extracts sensitive features DataFrame
    - Prepares feature matrix X
    Returns: (X, y, sensitive_df)
    """
    # Check column existence
    val_errors = validate_columns(df, target_col, sensitive_attrs)
    if val_errors:
        raise HTTPException(status_code=400, detail="; ".join(val_errors))

    # Drop rows with NaN in critical columns
    critical_cols = [target_col] + list(sensitive_attrs)
    cleaned_df = df.dropna(subset=critical_cols).copy()
    if cleaned_df.empty:
        raise HTTPException(
            status_code=400,
            detail="Dataset is empty after dropping missing values in target and sensitive columns.",
        )

    # Sensitive features preserve original values (categories / strings / bins)
    sensitive_df = cleaned_df[sensitive_attrs].copy()

    # Target conversion to binary 0/1
    raw_target = cleaned_df[target_col]
    fav_str = str(favorable_outcome).strip().lower()

    # Determine binary mapping
    if raw_target.dtype in [np.int64, np.int32, np.float64, np.float32, int, float]:
        # If already numeric 0/1 and fav_str matches "1" or 1
        unique_vals = sorted(raw_target.unique())
        if set(unique_vals).issubset({0, 1}):
            if fav_str in ["0", 0]:
                y = (raw_target == 0).astype(int)
            else:
                y = (raw_target == 1).astype(int)
        else:
            y = (raw_target.astype(str).str.strip().str.lower() == fav_str).astype(int)
    else:
        y = (raw_target.astype(str).str.strip().str.lower() == fav_str).astype(int)

    # Feature matrix X: drop the target column
    X = cleaned_df.drop(columns=[target_col])

    return X, y, sensitive_df
