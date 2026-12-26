import json
from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field, model_validator

class AuditConfigRequest(BaseModel):
    model_session_id: Optional[str] = None
    dataset_session_id: Optional[str] = None
    session_id: Optional[str] = None
    target_column: str
    sensitive_attributes: list[str]
    favorable_outcome: Any = "1"
    threshold: float = Field(default=0.5, ge=0.0, le=1.0)

    @model_validator(mode="after")
    def validate_sessions(self) -> "AuditConfigRequest":
        if not self.model_session_id and self.session_id:
            self.model_session_id = self.session_id
        if not self.dataset_session_id and self.session_id:
            self.dataset_session_id = self.session_id
            
        if not self.model_session_id or not self.dataset_session_id:
            raise ValueError("Either (model_session_id and dataset_session_id) or session_id must be provided")
            
        if not self.sensitive_attributes:
            raise ValueError("At least one sensitive attribute must be specified")
            
        return self

class AuditRunRequest(BaseModel):
    audit_id: str

class AuditResponse(BaseModel):
    id: str
    model_name: str
    model_filename: str
    model_format: str
    dataset_name: str
    dataset_filename: str
    target_column: str
    sensitive_attributes: list[str]
    favorable_outcome: str
    threshold: float
    status: str
    num_records: Optional[int] = None
    num_features: Optional[int] = None
    performance_metrics: Optional[dict[str, Any]] = None
    fairness_metrics: Optional[dict[str, Any]] = None
    group_metrics: Optional[dict[str, Any]] = None
    bias_findings: Optional[list[dict[str, Any]]] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

    @classmethod
    def from_record(cls, record: Any) -> "AuditResponse":
        def parse_json(val: Optional[str], default: Any) -> Any:
            if not val:
                return default
            try:
                return json.loads(val)
            except Exception:
                return default

        sens_attrs = parse_json(record.sensitive_attributes, [])
        if isinstance(sens_attrs, str):
            sens_attrs = [sens_attrs]

        return cls(
            id=str(record.id),
            model_name=record.model_name,
            model_filename=record.model_filename,
            model_format=record.model_format,
            dataset_name=record.dataset_name,
            dataset_filename=record.dataset_filename,
            target_column=record.target_column,
            sensitive_attributes=sens_attrs,
            favorable_outcome=str(record.favorable_outcome),
            threshold=float(record.threshold),
            status=record.status,
            num_records=record.num_records,
            num_features=record.num_features,
            performance_metrics=parse_json(record.performance_metrics, None),
            fairness_metrics=parse_json(record.fairness_metrics, None),
            group_metrics=parse_json(record.group_metrics, None),
            bias_findings=parse_json(record.bias_findings, None),
            error_message=record.error_message,
            created_at=record.created_at,
            completed_at=record.completed_at,
        )

class DatasetPreviewResponse(BaseModel):
    # Canonical backend fields
    columns: list[str]
    dtypes: dict[str, str]
    shape: list[int]
    preview_rows: list[dict[str, Any]]
    missing_values: dict[str, int]
    numerical_cols: list[str]
    categorical_cols: list[str]
    # Frontend-compatible aliases (optional so old callers still work)
    row_count: Optional[int] = None
    column_count: Optional[int] = None
    missing_values_count: Optional[int] = None
    column_types: Optional[dict[str, str]] = None


class UploadResponse(BaseModel):
    session_id: str
    filename: str
    file_size: int              # canonical backend field (bytes)
    file_type: str              # canonical backend field (e.g. 'onnx', 'csv')
    # Frontend-compatible aliases
    size: Optional[int] = None  # alias for file_size
    format: Optional[str] = None  # alias for file_type (uppercase, e.g. 'ONNX')
    row_count: Optional[int] = None
    column_count: Optional[int] = None
    message: Optional[str] = None

class HealthResponse(BaseModel):
    status: str
    version: str
    timestamp: str

class AuditListResponse(BaseModel):
    total: int
    items: list[AuditResponse]
