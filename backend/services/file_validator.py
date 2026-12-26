from pathlib import Path
import os
import pandas as pd
from fastapi import HTTPException
from config import settings

def validate_file_extension(filename: str, allowed_extensions: list[str]) -> str:
    """Validate that the file has an allowed extension."""
    ext = Path(filename).suffix.lower()
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file extension '{ext}'. Allowed extensions are: {', '.join(allowed_extensions)}",
        )
    return ext

def validate_file_size(file_path: Path, max_size_mb: int) -> int:
    """Validate that the file size is within limits in MB."""
    if not file_path.exists():
        raise HTTPException(status_code=404, detail=f"File not found: {file_path.name}")
    
    file_size_bytes = os.path.getsize(file_path)
    max_size_bytes = max_size_mb * 1024 * 1024
    if file_size_bytes > max_size_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File size {file_size_bytes / (1024 * 1024):.2f} MB exceeds maximum limit of {max_size_mb} MB",
        )
    if file_size_bytes == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty (0 bytes).")
    
    return file_size_bytes

def validate_csv_file(file_path: Path) -> tuple[int, int]:
    """Validate that CSV file can be parsed and is not empty. Return (row_count, col_count)."""
    encodings = ["utf-8", "latin1", "iso-8859-1", "cp1252"]
    df = None
    last_err = None

    for enc in encodings:
        try:
            df = pd.read_csv(file_path, encoding=enc, nrows=50)
            break
        except Exception as e:
            last_err = e

    if df is None:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to parse CSV file: {str(last_err)}. Ensure file is a valid delimited CSV.",
        )

    if df.empty or len(df.columns) == 0:
        raise HTTPException(
            status_code=400,
            detail="CSV file contains no readable columns or rows.",
        )

    # Count full rows efficiently
    try:
        total_rows = sum(1 for _ in open(file_path, "r", encoding="utf-8", errors="ignore")) - 1
        total_rows = max(0, total_rows)
    except Exception:
        total_rows = len(df)

    return total_rows, len(df.columns)

def validate_onnx_bytes(file_path: Path) -> bool:
    """Validate ONNX file by verifying magic bytes and loading structure."""
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Model file not found")
        
    try:
        with open(file_path, "rb") as f:
            header = f.read(16)
        if len(header) < 4:
            raise HTTPException(status_code=400, detail="ONNX model file is too small or truncated.")
            
        import onnx
        model = onnx.load(str(file_path))
        onnx.checker.check_model(model)
        return True
    except HTTPException:
        raise
    except Exception as e:
        # Fallback to test with onnxruntime
        try:
            import onnxruntime as ort
            _ = ort.InferenceSession(str(file_path), providers=["CPUExecutionProvider"])
            return True
        except Exception as ort_err:
            raise HTTPException(
                status_code=400,
                detail=f"Corrupt or invalid ONNX model: {str(e)} / {str(ort_err)}",
            )

def validate_model_file(file_path: Path, ext: str) -> str:
    """Validate model based on its extension."""
    if ext == ".onnx":
        validate_onnx_bytes(file_path)
        return "onnx"
    elif ext in [".joblib", ".pkl"]:
        try:
            import joblib
            obj = joblib.load(str(file_path))
            if not hasattr(obj, "predict"):
                raise HTTPException(
                    status_code=400,
                    detail="Loaded Python object does not implement a 'predict' method.",
                )
            return ext.lstrip(".")
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to load joblib/pickle model: {str(e)}",
            )
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported model extension: {ext}",
        )
