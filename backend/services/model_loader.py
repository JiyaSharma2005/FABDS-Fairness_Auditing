import logging
from pathlib import Path
from typing import Any, Optional
import numpy as np
import pandas as pd
from fastapi import HTTPException
import onnxruntime as ort

logger = logging.getLogger(__name__)

def load_onnx_model(path: Path | str) -> dict[str, Any]:
    """
    Load ONNX model using onnxruntime.
    Returns dictionary with session, input_names, input_shapes, input_types, output_names.
    """
    model_path = Path(path)
    if not model_path.exists():
        raise HTTPException(status_code=404, detail=f"ONNX model file not found: {model_path.name}")

    try:
        session = ort.InferenceSession(
            str(model_path),
            providers=["CPUExecutionProvider"],
        )
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to load ONNX model with onnxruntime: {str(e)}",
        )

    inputs = session.get_inputs()
    outputs = session.get_outputs()

    input_names = [inp.name for inp in inputs]
    input_shapes = [inp.shape for inp in inputs]
    input_types = [inp.type for inp in inputs]
    output_names = [out.name for out in outputs]

    return {
        "session": session,
        "input_names": input_names,
        "input_shapes": input_shapes,
        "input_types": input_types,
        "output_names": output_names,
    }

def prepare_features_for_onnx(
    inputs_meta: list[Any],
    X: pd.DataFrame,
) -> dict[str, np.ndarray]:
    """
    Format dataframe X into feed_dict matching ONNX input requirements.
    Supports single 2D tensor or multiple column-level inputs.
    """
    if len(inputs_meta) == 1:
        inp = inputs_meta[0]
        expected_shape = inp.shape  # e.g. [None, 6] or ['batch_size', 6]
        
        # Check expected number of features
        expected_features = None
        if len(expected_shape) == 2 and isinstance(expected_shape[1], int):
            expected_features = expected_shape[1]

        # Candidate feature sets from X
        # 1. Pure numerical columns if X contains categorical columns
        num_cols = list(X.select_dtypes(include=[np.number]).columns)
        
        candidate_df = None
        if expected_features is not None:
            if X.shape[1] == expected_features:
                candidate_df = X
            elif len(num_cols) == expected_features:
                candidate_df = X[num_cols]
            else:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Feature count mismatch: ONNX model expects {expected_features} features, "
                        f"but dataset features provide {X.shape[1]} columns (and {len(num_cols)} numerical columns). "
                        f"Columns present: {list(X.columns)}"
                    ),
                )
        else:
            # If shape is dynamic or unknown, prefer numerical columns if categoricals are present
            if len(num_cols) > 0 and len(num_cols) != X.shape[1]:
                candidate_df = X[num_cols]
            else:
                candidate_df = X

        # Convert to float32 numpy array
        try:
            arr = candidate_df.to_numpy(dtype=np.float32)
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to convert feature matrix to float32 for ONNX model: {str(e)}",
            )
        return {inp.name: arr}

    # Multiple input tensors (one per feature column)
    feed_dict = {}
    for inp in inputs_meta:
        if inp.name not in X.columns:
            raise HTTPException(
                status_code=400,
                detail=f"ONNX model requires input '{inp.name}' which was not found in the dataset columns: {list(X.columns)}",
            )
        col_data = X[inp.name].to_numpy()
        if "float" in inp.type:
            col_data = col_data.astype(np.float32)
        elif "int" in inp.type:
            col_data = col_data.astype(np.int64)
        if len(inp.shape) == 2:
            col_data = col_data.reshape(-1, 1)
        feed_dict[inp.name] = col_data

    return feed_dict

def predict_onnx(
    model_info: dict[str, Any] | ort.InferenceSession,
    X: pd.DataFrame,
    threshold: float = 0.5,
) -> tuple[np.ndarray, Optional[np.ndarray]]:
    """
    Run inference on ONNX model.
    Returns:
        (y_pred, y_prob) where:
        - y_pred is 1D binary numpy array of int (0 or 1)
        - y_prob is 1D numpy array of float positive-class probabilities, or None
    """
    if isinstance(model_info, ort.InferenceSession):
        session = model_info
        inputs_meta = session.get_inputs()
        output_names = [out.name for out in session.get_outputs()]
    else:
        session = model_info["session"]
        inputs_meta = session.get_inputs()
        output_names = model_info["output_names"]

    feed_dict = prepare_features_for_onnx(inputs_meta, X)

    try:
        raw_outputs = session.run(output_names, feed_dict)
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"ONNX runtime inference error: {str(e)}",
        )

    y_pred = None
    y_prob = None

    if len(raw_outputs) >= 2:
        # Standard skl2onnx classifier output: output[0] = labels, output[1] = probabilities
        labels_raw = raw_outputs[0]
        probs_raw = raw_outputs[1]

        # Extract probabilities
        if isinstance(probs_raw, np.ndarray):
            if probs_raw.ndim == 2 and probs_raw.shape[1] >= 2:
                # Column 1 is probability of positive class (label 1)
                y_prob = probs_raw[:, 1].astype(float)
            elif probs_raw.ndim == 1:
                y_prob = probs_raw.astype(float)
        elif isinstance(probs_raw, list):
            # Sequence of maps: [{0: 0.1, 1: 0.9}, ...]
            try:
                y_prob = np.array([item.get(1, item.get("1", 0.0)) for item in probs_raw], dtype=float)
            except Exception:
                y_prob = None

        if y_prob is not None:
            y_pred = (y_prob >= threshold).astype(int)
        else:
            y_pred = np.array(labels_raw).ravel().astype(int)

    elif len(raw_outputs) == 1:
        out = raw_outputs[0]
        if isinstance(out, np.ndarray):
            out_flat = out.ravel()
            # Check if output is probability scores (all between 0 and 1)
            if np.all((out_flat >= 0.0) & (out_flat <= 1.0)) and not np.array_equal(out_flat, out_flat.astype(int)):
                y_prob = out_flat.astype(float)
                y_pred = (y_prob >= threshold).astype(int)
            else:
                y_pred = out_flat.astype(int)

    if y_pred is None:
        raise HTTPException(
            status_code=400,
            detail="Could not extract predictions from ONNX model outputs.",
        )

    # Ensure binary 0/1 integer predictions
    y_pred = np.array(y_pred, dtype=int).ravel()
    # Map any positive class to 1, rest to 0
    if len(np.unique(y_pred)) > 2:
        y_pred = (y_pred > 0).astype(int)

    return y_pred, y_prob

def load_joblib_model(path: Path | str) -> Any:
    """
    Load joblib/pickle model.
    NOTE: For local development only.
    """
    import joblib
    model_path = Path(path)
    if not model_path.exists():
        raise HTTPException(status_code=404, detail=f"Joblib model file not found: {model_path.name}")

    logger.warning("WARNING: Loading joblib/pickle model. This should only be used for local development.")
    try:
        model = joblib.load(str(model_path))
        return model
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to load joblib model: {str(e)}",
        )

def predict_joblib(
    model: Any,
    X: pd.DataFrame,
    threshold: float = 0.5,
) -> tuple[np.ndarray, Optional[np.ndarray]]:
    """
    Run inference on joblib model.
    Returns (y_pred, y_prob).
    """
    # Prefer numerical features if model expects fewer features than X has
    candidate_X = X
    if hasattr(model, "n_features_in_"):
        expected_n = model.n_features_in_
        num_cols = list(X.select_dtypes(include=[np.number]).columns)
        if X.shape[1] != expected_n and len(num_cols) == expected_n:
            candidate_X = X[num_cols]

    y_prob = None
    if hasattr(model, "predict_proba"):
        try:
            probs = model.predict_proba(candidate_X)
            if probs.shape[1] >= 2:
                y_prob = probs[:, 1].astype(float)
                y_pred = (y_prob >= threshold).astype(int)
            else:
                y_pred = model.predict(candidate_X).astype(int)
        except Exception:
            y_pred = model.predict(candidate_X).astype(int)
    else:
        y_pred = model.predict(candidate_X).astype(int)

    y_pred = np.array(y_pred, dtype=int).ravel()
    return y_pred, y_prob
