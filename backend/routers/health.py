from datetime import datetime
from fastapi import APIRouter
from config import settings
from schemas.audit import HealthResponse

router = APIRouter(tags=["Health"])

@router.get("/health", response_model=HealthResponse)
def get_health():
    """Health check endpoint providing API operational status."""
    return HealthResponse(
        status="ok",
        version=settings.VERSION,
        timestamp=datetime.utcnow().isoformat(),
    )
