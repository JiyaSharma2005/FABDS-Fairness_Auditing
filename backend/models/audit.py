import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, Text, DateTime
from database import Base

class AuditRecord(Base):
    __tablename__ = "audit_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Model info
    model_session_id = Column(String(36), nullable=True)
    model_name = Column(String(255), nullable=False)
    model_filename = Column(String(255), nullable=False)
    model_format = Column(String(50), nullable=False)  # onnx, joblib, pkl
    
    # Dataset info
    dataset_session_id = Column(String(36), nullable=True)
    dataset_name = Column(String(255), nullable=False)
    dataset_filename = Column(String(255), nullable=False)
    
    # Audit configuration
    target_column = Column(String(100), nullable=False)
    sensitive_attributes = Column(Text, nullable=False)  # JSON list of attribute strings
    favorable_outcome = Column(String(50), nullable=False, default="1")
    threshold = Column(Float, nullable=False, default=0.5)
    
    # Status
    status = Column(String(50), nullable=False, default="pending")  # pending, running, completed, failed
    
    # Dataset summary
    num_records = Column(Integer, nullable=True)
    num_features = Column(Integer, nullable=True)
    
    # Computed metrics (stored as JSON text)
    performance_metrics = Column(Text, nullable=True)
    fairness_metrics = Column(Text, nullable=True)
    group_metrics = Column(Text, nullable=True)
    bias_findings = Column(Text, nullable=True)
    
    # Error tracking
    error_message = Column(Text, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
