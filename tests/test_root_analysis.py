import pytest
from fastapi.testclient import TestClient
from root_analysis_service import RootAnalysisService
from api.app import app

client = TestClient(app)

def test_root_analysis_nominal_healthy():
    service = RootAnalysisService(healthy_baseline_clear=5000)
    res = service.evaluate_root_health(red=245, green=245, blue=240, clear=4900)
    assert res["status_code"] == "NOMINAL_HEALTHY"
    assert res["badge_color"] == "#15803d"
    assert "white and healthy" in res["status_text_en"]
    assert res["brightness_pct"] == 98.0

def test_root_analysis_warning_stress():
    service = RootAnalysisService(healthy_baseline_clear=5000)
    res = service.evaluate_root_health(red=220, green=160, blue=90, clear=3200)
    assert res["status_code"] == "WARNING_STRESS"
    assert res["badge_color"] == "#d97706"
    assert "yellowing/browning" in res["status_text_en"]

def test_root_analysis_critical_alert():
    service = RootAnalysisService(healthy_baseline_clear=5000)
    res = service.evaluate_root_health(red=60, green=45, blue=35, clear=1200)
    assert res["status_code"] == "CRITICAL_ALERT"
    assert res["badge_color"] == "#dc2626"
    assert "Severe Root Rot" in res["status_text_en"]
    assert res["brightness_pct"] == 24.0

def test_api_root_analysis_endpoint():
    response = client.post("/api/v1/root-analysis", json={
        "red": 240,
        "green": 240,
        "blue": 240,
        "clear": 4800,
        "baseline_clear": 5000
    })
    assert response.status_code == 200
    data = response.json()
    assert data["status_code"] == "NOMINAL_HEALTHY"
    assert "sensor_info" in data
    assert data["sensor_info"]["sensor_module"] == "GY-33 TCS34725 RGB Photodiode Matrix"


def test_root_analysis_16bit_tcs34725_normalization():
    service = RootAnalysisService(healthy_baseline_clear=5000)
    # 16-bit raw values with strong red/green over blue -> WARNING_STRESS
    res = service.evaluate_root_health(red=12000, green=10000, blue=4000, clear=4500)
    assert res["status_code"] == "WARNING_STRESS"
    assert res["rgb"]["R"] == 255
    assert res["rgb"]["B"] < res["rgb"]["R"]


def test_npk_to_ph_adjustment_and_thingspeak_parsing():
    from soil_sensor_service import SoilSensorService
    import datetime

    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z")
    sample_feed = {
        "created_at": now_iso,
        "entry_id": 1,
        "field1": "120",   # High N -> lowers pH
        "field2": "30",
        "field3": "40",
        "field4": "240",
        "field5": "240",
        "field6": "240",
        "field7": "4800",
    }
    parsed = SoilSensorService.parse_thingspeak_feed(sample_feed)
    assert parsed["status"] == "valid"
    assert "pH" in parsed["readings_raw"]
    assert parsed["ph_estimation"] is not None
    assert parsed["ph_estimation"]["adjusted_ph"] < 6.8
    assert parsed["readings_raw"]["tcs_clear"] == 4800.0
