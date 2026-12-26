import uuid
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException
from config import settings
from schemas.audit import UploadResponse
from services import file_validator

router = APIRouter(prefix="/upload", tags=["Uploads"])

@router.post("/model", response_model=UploadResponse)
async def upload_model(file: UploadFile = File(...)):
    """
    Upload a machine learning model (.onnx, .joblib, or .pkl).
    Creates an isolated upload session.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename was not provided.")

    ext = file_validator.validate_file_extension(
        file.filename,
        settings.ALLOWED_MODEL_EXTENSIONS,
    )

    session_id = str(uuid.uuid4())
    session_dir = settings.UPLOADS_DIR / session_id
    session_dir.mkdir(parents=True, exist_ok=True)

    dest_filename = f"model{ext}"
    dest_path = session_dir / dest_filename

    # Save file to disk
    try:
        content = await file.read()
        with open(dest_path, "wb") as f:
            f.write(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to write model file: {str(e)}")

    # Validate file size and model integrity
    file_size = file_validator.validate_file_size(dest_path, settings.MAX_MODEL_SIZE_MB)
    model_type = file_validator.validate_model_file(dest_path, ext)

    return UploadResponse(
        session_id=session_id,
        filename=file.filename,
        file_size=file_size,
        file_type=model_type,
        size=file_size,
        format=model_type.upper(),
        message=f"Model uploaded successfully as {model_type.upper()}",
    )

@router.post("/dataset", response_model=UploadResponse)
async def upload_dataset(file: UploadFile = File(...)):
    """
    Upload a tabular evaluation dataset in CSV format.
    Creates an isolated upload session and returns basic column/row counts.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename was not provided.")

    ext = file_validator.validate_file_extension(
        file.filename,
        settings.ALLOWED_DATASET_EXTENSIONS,
    )

    session_id = str(uuid.uuid4())
    session_dir = settings.UPLOADS_DIR / session_id
    session_dir.mkdir(parents=True, exist_ok=True)

    dest_filename = "dataset.csv"
    dest_path = session_dir / dest_filename

    # Save file to disk
    try:
        content = await file.read()
        with open(dest_path, "wb") as f:
            f.write(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to write dataset file: {str(e)}")

    # Validate file size and CSV parseability
    file_size = file_validator.validate_file_size(dest_path, settings.MAX_DATASET_SIZE_MB)
    row_count, col_count = file_validator.validate_csv_file(dest_path)

    return UploadResponse(
        session_id=session_id,
        filename=file.filename,
        file_size=file_size,
        file_type="csv",
        size=file_size,
        format="CSV",
        row_count=row_count,
        column_count=col_count,
        message=f"Dataset uploaded: {row_count} rows, {col_count} columns",
    )
