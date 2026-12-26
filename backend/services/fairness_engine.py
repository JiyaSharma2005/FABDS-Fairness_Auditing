from typing import Any, Optional
import math
import numpy as np
import pandas as pd
from fairlearn.metrics import (
    MetricFrame,
    demographic_parity_difference,
    demographic_parity_ratio,
    equalized_odds_difference,
    selection_rate,
    false_positive_rate,
    false_negative_rate,
)
from sklearn.metrics import recall_score

def _safe_float(val: Any, default: Optional[float] = None) -> Optional[float]:
    """Safely convert numpy/scalar value to standard float, handling NaN/Inf."""
    if val is None:
        return default
    try:
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return default
        return round(f, 4)
    except (ValueError, TypeError):
        return default

def _safe_recall(y_true: Any, y_pred: Any) -> float:
    """Safe recall (True Positive Rate) with zero_division handled."""
    try:
        return float(recall_score(y_true, y_pred, zero_division=0))
    except Exception:
        return 0.0

def evaluate_fairness(
    y_true: np.ndarray | pd.Series,
    y_pred: np.ndarray | pd.Series,
    sensitive_features: pd.DataFrame,
    sensitive_attr_names: list[str],
) -> dict[str, Any]:
    """
    Core fairness evaluation using Fairlearn MetricFrame.
    Evaluates:
      - selection_rate
      - recall_score (TPR / Equal Opportunity)
      - false_positive_rate (FPR)
      - false_negative_rate (FNR)
      - demographic_parity_difference
      - demographic_parity_ratio
      - equalized_odds_difference
      - equal_opportunity_difference
      - fpr_difference & fnr_difference
    """
    y_true_arr = np.array(y_true, dtype=int).ravel()
    y_pred_arr = np.array(y_pred, dtype=int).ravel()

    metrics_dict = {
        "selection_rate": selection_rate,
        "tpr": _safe_recall,
        "fpr": false_positive_rate,
        "fnr": false_negative_rate,
    }

    all_fairness_scalars: dict[str, dict[str, Optional[float]]] = {}
    all_group_metrics: dict[str, dict[str, dict[str, Any]]] = {}
    warnings: dict[str, list[str]] = {}

    for attr in sensitive_attr_names:
        attr_warnings: list[str] = []
        if attr not in sensitive_features.columns:
            attr_warnings.append(f"Attribute '{attr}' missing from sensitive features dataset.")
            warnings[attr] = attr_warnings
            continue

        raw_series = sensitive_features[attr].astype(str).str.strip()

        # Group sample count validation
        group_counts = raw_series.value_counts().to_dict()
        for grp, cnt in group_counts.items():
            if cnt < 30:
                attr_warnings.append(
                    f"Group '{grp}' has only {cnt} sample(s) (<30). Metric estimates for this group may have high variance."
                )

        # Unique group count validation
        unique_groups = list(group_counts.keys())
        if len(unique_groups) < 2:
            attr_warnings.append(
                f"Attribute '{attr}' has fewer than 2 distinct groups. Disparity metrics cannot be computed."
            )
            warnings[attr] = attr_warnings
            all_fairness_scalars[attr] = {
                "demographic_parity_difference": 0.0,
                "demographic_parity_ratio": 1.0,
                "equalized_odds_difference": 0.0,
                "equal_opportunity_difference": 0.0,
                "fpr_difference": 0.0,
                "fnr_difference": 0.0,
            }
            all_group_metrics[attr] = {}
            continue

        # MetricFrame computation
        try:
            mf = MetricFrame(
                metrics=metrics_dict,
                y_true=y_true_arr,
                y_pred=y_pred_arr,
                sensitive_features=raw_series,
            )
            by_group_df = mf.by_group
        except Exception as e:
            attr_warnings.append(f"MetricFrame computation error for '{attr}': {str(e)}")
            by_group_df = pd.DataFrame()

        # Parse group level stats
        group_stats: dict[str, dict[str, Any]] = {}
        tpr_vals: list[float] = []
        fpr_vals: list[float] = []
        fnr_vals: list[float] = []
        sel_vals: list[float] = []

        for grp in unique_groups:
            grp_mask = (raw_series == grp).to_numpy()
            grp_y_true = y_true_arr[grp_mask]
            grp_y_pred = y_pred_arr[grp_mask]
            total_cnt = int(np.sum(grp_mask))
            pos_pred_cnt = int(np.sum(grp_y_pred == 1))

            if grp in by_group_df.index:
                sel = _safe_float(by_group_df.loc[grp, "selection_rate"], 0.0)
                tpr = _safe_float(by_group_df.loc[grp, "tpr"], 0.0)
                fpr = _safe_float(by_group_df.loc[grp, "fpr"], 0.0)
                fnr = _safe_float(by_group_df.loc[grp, "fnr"], 0.0)
            else:
                sel = _safe_float(pos_pred_cnt / total_cnt if total_cnt > 0 else 0.0)
                tpr = _safe_float(_safe_recall(grp_y_true, grp_y_pred))
                fpr = _safe_float(false_positive_rate(grp_y_true, grp_y_pred) if len(np.unique(grp_y_true)) > 1 else 0.0)
                fnr = _safe_float(false_negative_rate(grp_y_true, grp_y_pred) if len(np.unique(grp_y_true)) > 1 else 0.0)

            if tpr is not None:
                tpr_vals.append(tpr)
            if fpr is not None:
                fpr_vals.append(fpr)
            if fnr is not None:
                fnr_vals.append(fnr)
            if sel is not None:
                sel_vals.append(sel)

            group_stats[grp] = {
                "count": total_cnt,
                "positive_count": pos_pred_cnt,
                "selection_rate": sel,
                "tpr": tpr,
                "fpr": fpr,
                "fnr": fnr,
            }

        all_group_metrics[attr] = group_stats

        # Compute aggregate fairness disparity scalars
        try:
            dp_diff = _safe_float(demographic_parity_difference(y_true_arr, y_pred_arr, sensitive_features=raw_series), 0.0)
        except Exception:
            dp_diff = _safe_float(max(sel_vals) - min(sel_vals) if sel_vals else 0.0, 0.0)

        try:
            dp_ratio = _safe_float(demographic_parity_ratio(y_true_arr, y_pred_arr, sensitive_features=raw_series), 1.0)
        except Exception:
            dp_ratio = _safe_float(min(sel_vals) / max(sel_vals) if sel_vals and max(sel_vals) > 0 else 1.0, 1.0)

        try:
            eq_odds = _safe_float(equalized_odds_difference(y_true_arr, y_pred_arr, sensitive_features=raw_series), 0.0)
        except Exception:
            eq_odds = _safe_float(max(abs(max(tpr_vals) - min(tpr_vals)), abs(max(fpr_vals) - min(fpr_vals))) if tpr_vals and fpr_vals else 0.0, 0.0)

        eq_opp_diff = _safe_float((max(tpr_vals) - min(tpr_vals)) if len(tpr_vals) >= 2 else 0.0, 0.0)
        fpr_diff = _safe_float((max(fpr_vals) - min(fpr_vals)) if len(fpr_vals) >= 2 else 0.0, 0.0)
        fnr_diff = _safe_float((max(fnr_vals) - min(fnr_vals)) if len(fnr_vals) >= 2 else 0.0, 0.0)

        all_fairness_scalars[attr] = {
            "demographic_parity_difference": dp_diff,
            "demographic_parity_ratio": dp_ratio,
            "equalized_odds_difference": eq_odds,
            "equal_opportunity_difference": eq_opp_diff,
            "fpr_difference": fpr_diff,
            "fnr_difference": fnr_diff,
        }
        warnings[attr] = attr_warnings

    return {
        "fairness_metrics": all_fairness_scalars,
        "group_metrics": all_group_metrics,
        "warnings": warnings,
    }

def generate_bias_findings(fairness_results: dict[str, Any]) -> list[dict[str, Any]]:
    """
    Generate rule-based bias findings from actual computed metric values.
    Rules:
      - demographic_parity_difference > 0.1: flag substantial selection rate disparity
      - equal_opportunity_difference > 0.1: flag TPR disparity
      - equalized_odds_difference > 0.1: flag equalized odds violation
      - fpr_difference > 0.1: flag false positive rate disparity
      - fnr_difference > 0.1: flag false negative rate disparity
    """
    findings: list[dict[str, Any]] = []
    fairness_scalars = fairness_results.get("fairness_metrics", {})
    group_metrics = fairness_results.get("group_metrics", {})

    for attr, metrics in fairness_scalars.items():
        attr_has_bias = False

        dp_diff = metrics.get("demographic_parity_difference")
        dp_ratio = metrics.get("demographic_parity_ratio")
        eq_opp = metrics.get("equal_opportunity_difference")
        eq_odds = metrics.get("equalized_odds_difference")
        fpr_diff = metrics.get("fpr_difference")
        fnr_diff = metrics.get("fnr_difference")

        # 1. Demographic Parity
        if dp_diff is not None and dp_diff > 0.10:
            attr_has_bias = True
            severity = "high" if dp_diff > 0.20 else "medium"
            findings.append({
                "severity": severity,
                "metric": "demographic_parity_difference",
                "attribute": attr,
                "description": (
                    f"Substantial selection rate disparity detected across groups for '{attr}' "
                    f"(difference: {dp_diff:.4f}, ratio: {dp_ratio if dp_ratio is not None else 'N/A'}). "
                    "One or more demographic groups are approved/selected at significantly unequal rates."
                ),
                "value": dp_diff,
            })

        # 2. Equal Opportunity (TPR disparity)
        if eq_opp is not None and eq_opp > 0.10:
            attr_has_bias = True
            severity = "high" if eq_opp > 0.20 else "medium"
            findings.append({
                "severity": severity,
                "metric": "equal_opportunity_difference",
                "attribute": attr,
                "description": (
                    f"Disparity in True Positive Rate (TPR) detected across '{attr}' groups "
                    f"(difference: {eq_opp:.4f}). Qualified applicants in different groups "
                    "do not receive equal opportunity to be correctly approved."
                ),
                "value": eq_opp,
            })

        # 3. Equalized Odds
        if eq_odds is not None and eq_odds > 0.10:
            attr_has_bias = True
            severity = "high" if eq_odds > 0.20 else "medium"
            findings.append({
                "severity": severity,
                "metric": "equalized_odds_difference",
                "attribute": attr,
                "description": (
                    f"Equalized odds condition violated across '{attr}' groups "
                    f"(maximum difference: {eq_odds:.4f}). Error and success rates diverge significantly between groups."
                ),
                "value": eq_odds,
            })

        # 4. False Positive Rate disparity
        if fpr_diff is not None and fpr_diff > 0.10:
            attr_has_bias = True
            severity = "high" if fpr_diff > 0.20 else "medium"
            findings.append({
                "severity": severity,
                "metric": "false_positive_rate_difference",
                "attribute": attr,
                "description": (
                    f"Disparity in False Positive Rate (FPR) detected across '{attr}' groups "
                    f"(difference: {fpr_diff:.4f}). One group has a higher rate of unjustified favorable predictions."
                ),
                "value": fpr_diff,
            })

        # 5. False Negative Rate disparity
        if fnr_diff is not None and fnr_diff > 0.10:
            attr_has_bias = True
            severity = "high" if fnr_diff > 0.20 else "medium"
            findings.append({
                "severity": severity,
                "metric": "false_negative_rate_difference",
                "attribute": attr,
                "description": (
                    f"Disparity in False Negative Rate (FNR) detected across '{attr}' groups "
                    f"(difference: {fnr_diff:.4f}). Qualified individuals from certain groups are disproportionately denied."
                ),
                "value": fnr_diff,
            })

        # If no significant bias found, record a clean finding
        if not attr_has_bias:
            findings.append({
                "severity": "low",
                "metric": "overall_fairness",
                "attribute": attr,
                "description": (
                    f"Fairness evaluation for '{attr}' satisfies acceptable parity thresholds. "
                    f"All observed demographic and error rate disparities are <= 0.10."
                ),
                "value": dp_diff if dp_diff is not None else 0.0,
            })

    return findings
