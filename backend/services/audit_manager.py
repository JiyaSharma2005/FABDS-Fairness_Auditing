import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Any
import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from config import settings
from models.audit import AuditRecord
from services import dataset_processor, model_loader, performance_evaluator, fairness_engine

logger = logging.getLogger(__name__)

def resolve_file_path(session_id: str | None, filename: str, default_dir: Path) -> Path:
    """
    Resolve absolute path of an uploaded or sample file.
    Checks:
    1. uploads/{session_id}/{filename}
    2. Any matching file inside uploads/{session_id}/
    3. sample_data/{filename}
    4. Direct file path if exists
    """
    if session_id:
        sess_dir = settings.UPLOADS_DIR / session_id
        if sess_dir.exists():
            direct_candidate = sess_dir / filename
            if direct_candidate.exists():
                return direct_candidate
            # Search within session folder
            for p in sess_dir.iterdir():
                if p.is_file():
                    return p

    # Check sample_data dir
    sample_candidate = settings.SAMPLE_DATA_DIR / filename
    if sample_candidate.exists():
        return sample_candidate

    # Check default_dir
    fallback_candidate = default_dir / filename
    if fallback_candidate.exists():
        return fallback_candidate

    # Check as direct path
    p = Path(filename)
    if p.exists() and p.is_file():
        return p

    raise FileNotFoundError(f"Could not locate file '{filename}' for session '{session_id}' in uploads or sample directories.")

def run_audit(audit_id: str, db: Session) -> AuditRecord:
    """
    Executes the full algorithmic bias audit end-to-end.
    Updates the AuditRecord in database with results and status.
    """
    record = db.query(AuditRecord).filter(AuditRecord.id == audit_id).first()
    if not record:
        raise ValueError(f"AuditRecord with id '{audit_id}' does not exist.")

    # Mark as running
    record.status = "running"
    record.error_message = None
    db.commit()
    db.refresh(record)

    try:
        # 1. Locate files
        model_path = resolve_file_path(
            record.model_session_id,
            record.model_filename,
            settings.UPLOADS_DIR,
        )
        dataset_path = resolve_file_path(
            record.dataset_session_id,
            record.dataset_filename,
            settings.UPLOADS_DIR,
        )

        logger.info(f"Starting audit {audit_id}: model={model_path.name}, dataset={dataset_path.name}")

        # 2. Parse dataset
        df = dataset_processor.parse_csv(dataset_path)

        # Parse sensitive attributes list
        sensitive_attrs = json.loads(record.sensitive_attributes)
        if isinstance(sensitive_attrs, str):
            sensitive_attrs = [sensitive_attrs]

        # 3. Preprocess dataset
        X, y_true, sensitive_df = dataset_processor.preprocess(
            df=df,
            target_col=record.target_column,
            sensitive_attrs=sensitive_attrs,
            favorable_outcome=record.favorable_outcome,
        )

        # 4. Load model & Predict
        model_ext = model_path.suffix.lower()
        if model_ext == ".onnx":
            onnx_model_dict = model_loader.load_onnx_model(model_path)
            y_pred, y_prob = model_loader.predict_onnx(
                model_info=onnx_model_dict,
                X=X,
                threshold=record.threshold,
            )
        elif model_ext in [".joblib", ".pkl"]:
            joblib_model = model_loader.load_joblib_model(model_path)
            y_pred, y_prob = model_loader.predict_joblib(
                model=joblib_model,
                X=X,
                threshold=record.threshold,
            )
        else:
            raise ValueError(f"Unsupported model format '{model_ext}'")

        # 5. Evaluate Performance
        perf_results = performance_evaluator.evaluate_performance(
            y_true=y_true.to_numpy(),
            y_pred=y_pred,
            y_prob=y_prob,
        )

        # 6. Evaluate Fairness
        fairness_results = fairness_engine.evaluate_fairness(
            y_true=y_true.to_numpy(),
            y_pred=y_pred,
            sensitive_features=sensitive_df,
            sensitive_attr_names=sensitive_attrs,
        )

        # 7. Generate Rule-based Bias Findings
        bias_findings = fairness_engine.generate_bias_findings(fairness_results)

        # 8. Update DB Record with all outputs
        record.num_records = int(len(y_true))
        record.num_features = int(X.shape[1])
        record.performance_metrics = json.dumps(perf_results)
        record.fairness_metrics = json.dumps(fairness_results["fairness_metrics"])
        record.group_metrics = json.dumps(fairness_results["group_metrics"])
        record.bias_findings = json.dumps(bias_findings)
        record.status = "completed"
        record.completed_at = datetime.utcnow()
        record.error_message = None

        db.commit()
        db.refresh(record)
        logger.info(f"Audit {audit_id} completed successfully.")
        return record

    except Exception as exc:
        logger.exception(f"Audit {audit_id} failed: {exc}")
        record.status = "failed"
        record.error_message = str(exc)
        record.completed_at = datetime.utcnow()
        db.commit()
        db.refresh(record)
        raise
