# FABDS — Fairness Auditing & Bias Detection System

> **An AI-powered platform for measuring, visualizing, and reporting fairness disparities in machine learning models.**

FABDS is a full-stack web application designed to help developers, researchers, and data scientists audit their ML models for demographic bias. Upload a trained model, provide a labeled dataset with sensitive attributes, and get a comprehensive fairness report with group-level comparisons, bias findings, and a downloadable PDF audit report.

---

## Features

- **ONNX Model Support** — Upload portable `.onnx` models (primary format) or `.joblib`/`.pkl` for local development
- **Multi-Attribute Fairness Analysis** — Evaluate fairness across multiple sensitive attributes simultaneously (gender, age group, income category, etc.)
- **Fairlearn-Powered Metrics** — Uses industry-standard Fairlearn `MetricFrame` for accurate disparity calculations
- **Group-Level Comparisons** — Selection rate, TPR, FPR, and FNR for each demographic group
- **Rule-Based Bias Findings** — Every finding is derived from actual computed metric values; no fabricated scores
- **PDF Audit Reports** — Professional ReportLab-generated reports with tables, methodology, and recommendations
- **Audit History** — All audits persisted in SQLite; previous results always accessible
- **Interactive Dashboard** — Real-time charts powered by Recharts, animated with Framer Motion
- **4-Step Upload Wizard** — Guided workflow from upload to results with live dataset preview

---

## Technologies Used

### Frontend
| Technology | Purpose |
|---|---|
| Next.js 16 (App Router) | React framework with file-based routing |
| TypeScript | Type-safe frontend development |
| Tailwind CSS | Utility-first styling |
| Framer Motion | Scroll and transition animations |
| Recharts | Bar charts for group fairness comparisons |
| Lucide React | Icon library |
| Axios | Typed HTTP client for API calls |

### Backend
| Technology | Purpose |
|---|---|
| Python 3.10+ | Backend language |
| FastAPI | REST API framework with automatic OpenAPI docs |
| SQLAlchemy + SQLite | ORM and persistent audit storage |
| Pandas + NumPy | Dataset processing and numerical computation |
| Scikit-learn | Model performance metrics |
| Fairlearn | Core fairness metric computation (MetricFrame) |
| ONNX Runtime | Portable model inference |
| skl2onnx | Sklearn → ONNX model export |
| ReportLab | PDF audit report generation |

---

## Architecture

```
FABDS/
├── backend/          # Python FastAPI backend (port 8000)
│   ├── main.py       # FastAPI app, CORS, routing
│   ├── config.py     # Environment settings
│   ├── database.py   # SQLAlchemy/SQLite setup
│   ├── models/       # ORM models (AuditRecord)
│   ├── schemas/      # Pydantic request/response schemas
│   ├── routers/      # API route handlers
│   │   ├── health.py
│   │   ├── upload.py
│   │   ├── dataset.py
│   │   └── audit.py
│   ├── services/     # Business logic
│   │   ├── file_validator.py
│   │   ├── dataset_processor.py
│   │   ├── model_loader.py
│   │   ├── fairness_engine.py       ← Core fairness evaluation
│   │   ├── performance_evaluator.py
│   │   ├── report_generator.py      ← PDF generation
│   │   └── audit_manager.py         ← Pipeline orchestrator
│   ├── uploads/      # Temporary upload sessions (auto-created)
│   └── sample_data/  # Sample model + dataset for demo
│
└── frontend/         # Next.js 16 frontend (port 3000)
    └── src/
        ├── app/      # Pages (App Router)
        │   ├── page.tsx            # Landing page
        │   ├── dashboard/          # Dashboard
        │   ├── upload/             # 4-step upload wizard
        │   ├── audit/[id]/         # Audit results
        │   └── history/            # Audit history
        ├── components/  # Reusable UI components
        ├── lib/api.ts   # Typed API client
        └── types/       # TypeScript interfaces
```

---

## Installation

### Prerequisites
- **Python 3.10+** (`python --version`)
- **Node.js 20.9+** (`node --version`)
- **npm** or **yarn**

### 1. Clone / navigate to the project

```bash
cd "d:\FABDS Project 7th Sem"
```

### 2. Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

> **Note**: This installs FastAPI, Fairlearn, ONNX Runtime, Scikit-learn, ReportLab, and all other dependencies. Expect 3–5 minutes on first install.

### 3. Frontend Setup

```bash
cd frontend
npm install
```

---

## Running the Application

### Start the Backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

The backend will be available at: `http://localhost:8000`  
Interactive API docs: `http://localhost:8000/docs`

### Start the Frontend

Open a second terminal:

```bash
cd frontend
npm run dev
```

The application will be available at: `http://localhost:3000`

---

## How to Use FABDS

### Option A: Use Sample Data (Recommended for Demo)

The sample data is pre-generated at `backend/sample_data/`:
- **Model**: `sample_model.onnx` — Random Forest trained on synthetic loan data (88.75% test accuracy)
- **Dataset**: `sample_dataset.csv` — 2,000 synthetic records with measured gender bias

**Steps:**
1. Open `http://localhost:3000`
2. Click **Start Auditing** → Upload Wizard
3. **Step 1**: Upload `backend/sample_data/sample_model.onnx`
4. **Step 2**: Upload `backend/sample_data/sample_dataset.csv`
5. **Step 3**: Configure:
   - Target variable: `loan_approved`
   - Sensitive attributes: `gender`, `age_group`, `income_category`
   - Favorable outcome: `1`
   - Threshold: `0.5`
6. **Step 4**: Click **Run Audit**
7. View results → Download PDF Report

### Option B: Bring Your Own Model

**Supported model formats:**
| Format | Extension | Notes |
|---|---|---|
| ONNX | `.onnx` | **Recommended** — portable, safe, cross-platform |
| Joblib | `.joblib` | Local development only |
| Pickle | `.pkl` | Local development only |

**Dataset requirements:**
- CSV format
- Must contain a binary target column (0/1)
- Must contain at least one sensitive attribute column (categorical values)
- Features must be compatible with the model's expected input

---

## Fairness Metrics Explained

| Metric | Formula | Threshold |
|---|---|---|
| **Demographic Parity Difference** | max(selection_rate) − min(selection_rate) | < 0.10 acceptable |
| **Demographic Parity Ratio** | min(selection_rate) / max(selection_rate) | > 0.80 acceptable (80% rule) |
| **Equal Opportunity Difference** | max(TPR) − min(TPR) | < 0.10 acceptable |
| **Equalized Odds Difference** | max(TPR diff, FPR diff) | < 0.10 acceptable |
| **FPR Difference** | max(FPR) − min(FPR) | < 0.10 acceptable |
| **FNR Difference** | max(FNR) − min(FNR) | < 0.10 acceptable |

> **Important**: Statistical disparity in these metrics does not constitute proof of intentional discrimination or legal non-compliance. These metrics are analytical tools to guide further investigation.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/upload/model` | Upload ML model file |
| `POST` | `/api/upload/dataset` | Upload CSV dataset |
| `GET` | `/api/dataset/preview/{session_id}` | Dataset preview + stats |
| `POST` | `/api/audit/configure` | Create and configure audit |
| `POST` | `/api/audit/run/{audit_id}` | Execute audit pipeline |
| `GET` | `/api/audit/{audit_id}` | Get audit results |
| `GET` | `/api/audit/history` | List all audits |
| `GET` | `/api/audit/{audit_id}/report` | Download PDF report |

Full interactive docs at: `http://localhost:8000/docs`

---

## Sample Data Details

The sample dataset (`sample_dataset.csv`) is synthetically generated with `numpy` seed 42:

| Column | Type | Description |
|---|---|---|
| `age` | Numeric | Applicant age (22–65) |
| `income` | Numeric | Annual income ($20K–$150K) |
| `credit_score` | Numeric | Credit score (300–850) |
| `loan_amount` | Numeric | Requested loan ($5K–$100K) |
| `employment_years` | Numeric | Years employed (0–20) |
| `debt_ratio` | Numeric | Debt-to-income ratio (0.05–0.6) |
| `gender` | Categorical | Male / Female |
| `age_group` | Categorical | Young / Middle-aged / Senior |
| `income_category` | Categorical | Low / Medium / High |
| `loan_approved` | Binary | 0 = Denied, 1 = Approved (target) |

**Measured Bias in Sample Data:**
- Gender: Female 23.46% vs Male 65.86% approval rate (Disparity: 42.4%)
- Age Group: Young 30.77%, Middle-aged 45.14%, Senior 55.14%
- Income Category: Low 17.01%, Medium 41.96%, High 74.35%

---

## Known Limitations

1. **Synchronous audit execution**: Audits run synchronously. Large datasets (>50K rows) may cause request timeouts. Future versions should use background task queues (Celery/Redis).
2. **Binary classification only**: Fairness metrics are currently defined for binary classifiers only. Multi-class support is not implemented.
3. **ONNX feature alignment**: The ONNX model loader aligns features by name/position. Models with non-standard input schemas may require manual feature ordering.
4. **No authentication**: The MVP has no user authentication. Do not deploy to a public server without adding auth middleware.
5. **Local file storage**: Uploaded files are stored locally in `backend/uploads/`. No cloud storage integration in MVP.
6. **PDF chart limitations**: PDF reports include metric tables but not rendered chart images (charts are interactive in the web UI only).

---

## Regenerating Sample Data

```bash
cd backend
python sample_data/generate_sample.py
```

This regenerates `sample_dataset.csv` and `sample_model.onnx` with seed 42.

---

## License

This project was built as an academic 7th Semester project demonstrating AI fairness auditing concepts.

---

*Built with ❤️ using FastAPI, Next.js, Fairlearn, and ONNX Runtime*
