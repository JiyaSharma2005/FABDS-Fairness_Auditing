from pathlib import Path
from fastapi import APIRouter, HTTPException
from config import settings
from schemas.audit import DatasetPreviewResponse
from services import dataset_processor

router = APIRouter(prefix="/dataset", tags=["Dataset"])

@router.get("/preview/{session_id}", response_model=DatasetPreviewResponse)
def get_dataset_preview(session_id: str):
    """
    Retrieve preview metadata, summary statistics, and first 10 rows of an uploaded dataset.
    Supports session IDs from uploads or the built-in 'sample' dataset.
    """
    candidate_paths = [
        settings.UPLOADS_DIR / session_id / "dataset.csv",
        settings.UPLOADS_DIR / session_id,
        settings.SAMPLE_DATA_DIR / "sample_dataset.csv",
    ]

    target_file: Path | None = None

    # Check direct file or search inside directory
    for p in candidate_paths:
        if p.is_file():
            target_file = p
            break
        elif p.is_dir():
            for child in p.iterdir():
                if child.is_file() and child.suffix.lower() == ".csv":
                    target_file = child
                    break
            if target_file:
                break

    if not target_file or not target_file.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Dataset not found for session_id '{session_id}'. Please upload a valid CSV first.",
        )

    df = dataset_processor.parse_csv(target_file)
    preview_data = dataset_processor.get_preview(df)

    return DatasetPreviewResponse(**preview_data)
