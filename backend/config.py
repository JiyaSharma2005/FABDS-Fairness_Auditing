from pathlib import Path
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "FABDS API"
    VERSION: str = "1.0.0"
    DEBUG: bool = True
    BACKEND_PORT: int = 8000
    FRONTEND_URL: str = "http://localhost:3000"
    
    BASE_DIR: Path = Path(__file__).parent.resolve()
    UPLOADS_DIR: Path = BASE_DIR / "uploads"
    SAMPLE_DATA_DIR: Path = BASE_DIR / "sample_data"
    DB_URL: str = "sqlite:///./fabds.db"
    
    MAX_MODEL_SIZE_MB: int = 100
    MAX_DATASET_SIZE_MB: int = 50
    
    ALLOWED_MODEL_EXTENSIONS: list[str] = [".onnx", ".joblib", ".pkl"]
    ALLOWED_DATASET_EXTENSIONS: list[str] = [".csv"]
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
settings.UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
settings.SAMPLE_DATA_DIR.mkdir(parents=True, exist_ok=True)
