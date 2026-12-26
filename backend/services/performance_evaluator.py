from typing import Any, Optional
import math
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    roc_auc_score,
)

def evaluate_performance(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_prob: Optional[np.ndarray] = None,
) -> dict[str, Any]:
    """
    Compute standard binary classification performance metrics:
    - accuracy
    - precision
    - recall
    - f1_score
    - confusion_matrix: [[TN, FP], [FN, TP]]
    - roc_auc (if probability estimates are provided)
    """
    yt = np.array(y_true, dtype=int).ravel()
    yp = np.array(y_pred, dtype=int).ravel()

    acc = float(accuracy_score(yt, yp))
    prec = float(precision_score(yt, yp, zero_division=0))
    rec = float(recall_score(yt, yp, zero_division=0))
    f1 = float(f1_score(yt, yp, zero_division=0))

    cm = confusion_matrix(yt, yp).tolist()

    roc_auc = None
    if y_prob is not None:
        try:
            prob_arr = np.array(y_prob, dtype=float).ravel()
            # Only compute if true labels contain both 0 and 1
            if len(np.unique(yt)) > 1 and len(prob_arr) == len(yt):
                auc_val = float(roc_auc_score(yt, prob_arr))
                if not (math.isnan(auc_val) or math.isinf(auc_val)):
                    roc_auc = round(auc_val, 4)
        except Exception:
            roc_auc = None

    return {
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "roc_auc": roc_auc,
        "confusion_matrix": cm,
    }
