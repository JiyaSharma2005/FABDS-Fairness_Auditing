"""
Complete API integration test for FABDS backend.
Tests the full workflow: upload model -> upload dataset -> configure -> run -> get result -> download report
"""
import json
import sys
import requests
from pathlib import Path

BASE_URL = "http://127.0.0.1:8000"
SAMPLE_MODEL = Path("sample_data/sample_model.onnx")
SAMPLE_DATASET = Path("sample_data/sample_dataset.csv")

def test_health():
    r = requests.get(f"{BASE_URL}/api/health")
    assert r.status_code == 200, f"Health check failed: {r.text}"
    data = r.json()
    assert data["status"] == "ok"
    print(f"[PASS] Health: {data}")

def test_upload_model():
    with open(SAMPLE_MODEL, "rb") as f:
        r = requests.post(f"{BASE_URL}/api/upload/model", files={"file": ("sample_model.onnx", f, "application/octet-stream")})
    assert r.status_code == 200, f"Model upload failed: {r.text}"
    data = r.json()
    assert "session_id" in data
    assert data["file_type"] in ["onnx", "ONNX"]
    assert data["size"] == data["file_size"]  # alias check
    print(f"[PASS] Model upload: session_id={data['session_id']}, format={data['format']}")
    return data["session_id"]

def test_upload_dataset():
    with open(SAMPLE_DATASET, "rb") as f:
        r = requests.post(f"{BASE_URL}/api/upload/dataset", files={"file": ("sample_dataset.csv", f, "text/csv")})
    assert r.status_code == 200, f"Dataset upload failed: {r.text}"
    data = r.json()
    assert "session_id" in data
    assert data["row_count"] == 2000
    assert data["column_count"] == 10
    print(f"[PASS] Dataset upload: session_id={data['session_id']}, rows={data['row_count']}, cols={data['column_count']}")
    return data["session_id"]

def test_dataset_preview(session_id: str):
    r = requests.get(f"{BASE_URL}/api/dataset/preview/{session_id}")
    assert r.status_code == 200, f"Preview failed: {r.text}"
    data = r.json()
    assert "columns" in data
    assert "loan_approved" in data["columns"]
    assert "gender" in data["columns"]
    assert data["row_count"] == 2000
    assert data["column_count"] == 10
    assert "column_types" in data  # alias check
    assert isinstance(data["missing_values_count"], int)  # alias check
    print(f"[PASS] Dataset preview: {data['row_count']} rows, columns={data['columns'][:5]}...")
    return data["columns"]

def test_configure_audit(model_session_id: str, dataset_session_id: str):
    payload = {
        "model_session_id": model_session_id,
        "dataset_session_id": dataset_session_id,
        "target_column": "loan_approved",
        "sensitive_attributes": ["gender", "age_group", "income_category"],
        "favorable_outcome": "1",
        "threshold": 0.5
    }
    r = requests.post(f"{BASE_URL}/api/audit/configure", json=payload)
    assert r.status_code == 200, f"Configure failed: {r.text}"
    data = r.json()
    assert "id" in data
    assert data["status"] == "pending"
    print(f"[PASS] Configure audit: audit_id={data['id']}, status={data['status']}")
    return data["id"]

def test_run_audit(audit_id: str):
    print(f"  Running audit {audit_id}... (this takes ~10-30s)")
    r = requests.post(f"{BASE_URL}/api/audit/run/{audit_id}", timeout=120)
    assert r.status_code == 200, f"Run audit failed: {r.text}"
    data = r.json()
    assert data["status"] == "completed", f"Audit status: {data['status']}, error: {data.get('error_message')}"
    assert data["num_records"] == 2000
    assert data["performance_metrics"] is not None
    assert data["fairness_metrics"] is not None
    assert data["bias_findings"] is not None
    assert data["group_metrics"] is not None
    
    perf = data["performance_metrics"]
    assert perf["accuracy"] > 0.8, f"Accuracy too low: {perf['accuracy']}"
    assert perf["f1_score"] > 0.7, f"F1 too low: {perf['f1_score']}"
    
    fairness = data["fairness_metrics"]
    assert "gender" in fairness
    assert "age_group" in fairness
    assert "income_category" in fairness
    
    # Check gender disparity (should be HIGH)
    gender_dpd = fairness["gender"]["demographic_parity_difference"]
    assert gender_dpd > 0.2, f"Expected substantial gender disparity, got {gender_dpd}"
    
    findings = data["bias_findings"]
    assert len(findings) > 0, "Expected at least 1 bias finding"
    high_findings = [f for f in findings if f["severity"] == "high"]
    assert len(high_findings) > 0, "Expected at least 1 HIGH severity finding"
    
    print(f"[PASS] Run audit: status=completed, records={data['num_records']}")
    print(f"       Accuracy={perf['accuracy']:.4f}, F1={perf['f1_score']:.4f}")
    print(f"       Gender DPD={gender_dpd:.4f}, Findings={len(findings)} ({len(high_findings)} high)")
    return data

def test_get_audit(audit_id: str):
    r = requests.get(f"{BASE_URL}/api/audit/{audit_id}")
    assert r.status_code == 200, f"Get audit failed: {r.text}"
    data = r.json()
    assert data["id"] == audit_id
    assert data["status"] == "completed"
    print(f"[PASS] Get audit by ID: {audit_id[:8]}..., status={data['status']}")

def test_audit_history():
    r = requests.get(f"{BASE_URL}/api/audit/history")
    assert r.status_code == 200, f"History failed: {r.text}"
    data = r.json()
    assert len(data) > 0, "Expected at least one audit in history"
    print(f"[PASS] Audit history: {len(data)} audit(s) found")

def test_download_report(audit_id: str):
    r = requests.get(f"{BASE_URL}/api/audit/{audit_id}/report", timeout=60)
    assert r.status_code == 200, f"Report download failed: {r.text}"
    assert r.headers["content-type"] == "application/pdf"
    assert len(r.content) > 1000, f"PDF too small: {len(r.content)} bytes"
    with open("test_report.pdf", "wb") as f:
        f.write(r.content)
    print(f"[PASS] PDF report: {len(r.content)/1024:.1f} KB, saved to test_report.pdf")

if __name__ == "__main__":
    print("\n" + "="*60)
    print("FABDS API Integration Test Suite")
    print("="*60 + "\n")
    
    passed = 0
    failed = 0
    
    try:
        test_health(); passed += 1
        model_sess = test_upload_model(); passed += 1
        dataset_sess = test_upload_dataset(); passed += 1
        columns = test_dataset_preview(dataset_sess); passed += 1
        audit_id = test_configure_audit(model_sess, dataset_sess); passed += 1
        audit_data = test_run_audit(audit_id); passed += 1
        test_get_audit(audit_id); passed += 1
        test_audit_history(); passed += 1
        test_download_report(audit_id); passed += 1
    except AssertionError as e:
        print(f"[FAIL] {e}")
        failed += 1
    except Exception as e:
        print(f"[ERROR] Unexpected: {e}")
        failed += 1
    
    print("\n" + "="*60)
    print(f"Results: {passed} passed, {failed} failed")
    print("="*60)
    
    sys.exit(0 if failed == 0 else 1)
