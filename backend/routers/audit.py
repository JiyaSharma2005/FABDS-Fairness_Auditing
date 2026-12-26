import json
import uuid
from pathlib import Path
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from config import settings
from database import get_db
from models.audit import AuditRecord
from schemas.audit import (
    AuditConfigRequest,
    AuditResponse,
    AuditRunRequest,
)
from services import (
    dataset_processor,
    report_generator,
    audit_manager,
)

router = APIRouter(prefix="/audit", tags=["Audit"])

def _find_session_file(session_id: str, default_name: str, allowed_exts: list[str]) -> Path:
    """Find a target file within an upload session directory or sample_data directory."""
    if session_id.lower() == "sample":
        sample_path = settings.SAMPLE_DATA_DIR / default_name
        if sample_path.exists():
            return sample_path
        # Search sample directory
        for p in settings.SAMPLE_DATA_DIR.iterdir():
            if p.is_file() and p.suffix.lower() in allowed_exts:
                return p

    sess_dir = settings.UPLOADS_DIR / session_id
    if sess_dir.exists():
        direct = sess_dir / default_name
        if direct.exists():
            return direct
        for p in sess_dir.iterdir():
            if p.is_file() and p.suffix.lower() in allowed_exts:
                return p

    # Fallback to sample dir
    sample_path = settings.SAMPLE_DATA_DIR / default_name
    if sample_path.exists():
        return sample_path

    raise HTTPException(
        status_code=404,
        detail=f"No matching file found for session ID '{session_id}'.",
    )

@router.post("/configure", response_model=AuditResponse)
def configure_audit(config: AuditConfigRequest, db: Session = Depends(get_db)):
    """
    Configure a new fairness audit:
    - Verifies uploaded model and dataset sessions exist
    - Validates target column and sensitive attributes against dataset
    - Creates an AuditRecord in pending state
    """
    # 1. Resolve dataset file
    dataset_path = _find_session_file(
        session_id=config.dataset_session_id,
        default_name="dataset.csv",
        allowed_exts=[".csv"],
    )

    # 2. Resolve model file
    model_path = _find_session_file(
        session_id=config.model_session_id,
        default_name="model.onnx",
        allowed_exts=settings.ALLOWED_MODEL_EXTENSIONS,
    )

    # 3. Read dataset headers and validate configuration
    df = dataset_processor.parse_csv(dataset_path)
    val_errors = dataset_processor.validate_columns(
        df=df,
        target_col=config.target_column,
        sensitive_attrs=config.sensitive_attributes,
    )
    if val_errors:
        raise HTTPException(
            status_code=400,
            detail="; ".join(val_errors),
        )

    model_format = model_path.suffix.lstrip(".").lower()

    # 4. Create AuditRecord
    audit_id = str(uuid.uuid4())
    record = AuditRecord(
        id=audit_id,
        model_session_id=config.model_session_id,
        model_name=model_path.stem,
        model_filename=model_path.name,
        model_format=model_format,
        dataset_session_id=config.dataset_session_id,
        dataset_name=dataset_path.stem,
        dataset_filename=dataset_path.name,
        target_column=config.target_column,
        sensitive_attributes=json.dumps(config.sensitive_attributes),
        favorable_outcome=str(config.favorable_outcome),
        threshold=float(config.threshold),
        status="pending",
        num_records=len(df),
        num_features=len(df.columns) - 1,
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return AuditResponse.from_record(record)

@router.post("/run/{audit_id}", response_model=AuditResponse)
def run_audit_endpoint(audit_id: str, db: Session = Depends(get_db)):
    """
    Execute an audit synchronously and return the full audit findings and metrics.
    """
    record = db.query(AuditRecord).filter(AuditRecord.id == audit_id).first()
    if not record:
        raise HTTPException(status_code=404, detail=f"Audit with ID '{audit_id}' not found.")

    try:
        updated_record = audit_manager.run_audit(audit_id, db)
        return AuditResponse.from_record(updated_record)
    except Exception as e:
        db.refresh(record)
        raise HTTPException(
            status_code=500,
            detail=f"Audit execution failed: {str(e)}",
        )

@router.get("/history", response_model=list[AuditResponse])
def get_audit_history(db: Session = Depends(get_db)):
    """
    Retrieve historical audits ordered from newest to oldest.
    """
    records = db.query(AuditRecord).order_by(AuditRecord.created_at.desc()).all()
    return [AuditResponse.from_record(r) for r in records]

@router.get("/{audit_id}", response_model=AuditResponse)
def get_audit_by_id(audit_id: str, db: Session = Depends(get_db)):
    """
    Retrieve complete audit details and metric results by audit ID.
    """
    record = db.query(AuditRecord).filter(AuditRecord.id == audit_id).first()
    if not record:
        raise HTTPException(status_code=404, detail=f"Audit with ID '{audit_id}' not found.")

    return AuditResponse.from_record(record)

@router.get("/{audit_id}/report")
def download_audit_report(audit_id: str, db: Session = Depends(get_db)):
    """
    Generate and download a professional PDF audit report.
    """
    record = db.query(AuditRecord).filter(AuditRecord.id == audit_id).first()
    if not record:
        raise HTTPException(status_code=404, detail=f"Audit with ID '{audit_id}' not found.")

    if record.status != "completed":
        raise HTTPException(
            status_code=400,
            detail=f"Audit report cannot be generated for an audit with status '{record.status}'.",
        )

    try:
        pdf_bytes = report_generator.generate_pdf_report(record)
        filename = f"FABDS_Audit_{audit_id[:8]}.pdf"
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate PDF audit report: {str(e)}",
        )
