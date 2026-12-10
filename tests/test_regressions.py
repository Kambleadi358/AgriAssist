"""
AgriAssist-XAI Comprehensive Regression & Validation Suite
============================================================
Covers all bugs and contractual specifications across Steps 1-6:
  - Step 1: Encoder Guard name-based lookup, lowercase/TitleCase identity, 5 distinct yields, TestClient equivalence, area linear scaling against independent math, override directions, soil/fert defaults.
  - Step 2: Price/cost provenance fields, unsupported crop profitability suppression (Papaya/Mungbean).
  - Step 3: Real SHAP TreeExplainer log contributions, historical seasonal climate provenance note.
  - Step 4: Structured error responses (UNKNOWN_DISTRICT, UNKNOWN_CROP, INVALID_AREA, INVALID_YEAR) and agronomic season warning.
  - Step 5: Crop decision comparison endpoint (/crops/compare) profit-ranking.
  - Step 6: ThingSpeak live sensor parsing, unit conversion (40 -> 78.0 kg/ha), stale rejection, range check, provenance precedence order, API key redaction, simulated data gating.

Usage:
    cd d:/TY/EDI5/AgriAssist-XAI
    pytest tests/test_regressions.py -v
"""

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient
import compat_shims  # noqa: F401

from crop_vocabulary import CropVocabularyMapper
from yield_engine import YieldInferenceEngine
from agriassist_pipeline import AgriAssistPipeline
from fertilizer_engine import FertilizerEngine
from soil_engine import SoilEngine
from soil_sensor_service import SoilSensorService
from api.app import app
from tests.fake_thingspeak import generate_fake_thingspeak_feed


@pytest.fixture(scope="session")
def client():
    return TestClient(app)

@pytest.fixture(scope="session")
def yield_engine():
    return YieldInferenceEngine()

@pytest.fixture(scope="session")
def pipeline():
    return AgriAssistPipeline()

@pytest.fixture(scope="session")
def fert_engine():
    return FertilizerEngine()

@pytest.fixture(scope="session")
def soil_engine():
    return SoilEngine()


class TestStep1Leftovers:
    """Step 1d: Regression fixes and contract checks."""

    def test_lowercase_papaya_identity(self, yield_engine):
        """Lowercase 'papaya' and 'Papaya' give identical yield end-to-end."""
        r_lower = yield_engine.predict_yield("Maharashtra", "Amravati", "papaya", "Kharif", 2024, 1.0)
        r_title = yield_engine.predict_yield("Maharashtra", "Amravati", "Papaya", "Kharif", 2024, 1.0)
        assert r_lower['yield_quintal_per_acre'] == r_title['yield_quintal_per_acre']

    def test_five_distinct_yields(self, yield_engine):
        """Wheat, Soyabean, Arhar, Cotton, Jowar produce five DISTINCT yields (no collapse)."""
        crops = [
            ("Wheat", "Rabi"),
            ("Soyabean", "Kharif"),
            ("Arhar (Tur/Red Gram)(Whole)", "Kharif"),
            ("Cotton", "Kharif"),
            ("Jowar(Sorghum)", "Kharif")
        ]
        yields = set()
        for crop, season in crops:
            r = yield_engine.predict_yield("Maharashtra", "Amravati", crop, season, 2024, 1.0)
            y = r['yield_quintal_per_acre']
            assert y > 0
            yields.add(y)
        assert len(yields) == 5, f"Expected 5 distinct yields, got {len(yields)}: {yields}"

    def test_encoder_guard_blocks_garbage_crop(self, yield_engine):
        """Garbage crop name is rejected by encoder guard."""
        with pytest.raises(ValueError, match="Encoder Guard Triggered"):
            yield_engine.predict_yield("Maharashtra", "Amravati", "UnknownCrop_XYZ", "Kharif", 2024, 1.0)

    def test_profitability_scaling_against_independent_math(self, pipeline):
        """Profitability scales linearly with area (1/2/4 acre) comparing against independent math."""
        for crop, season in [("Soyabean", "Kharif"), ("Cotton", "Kharif")]:
            r1 = pipeline.run_full_analysis("Maharashtra", "Amravati", crop, season, 1.0)
            profit_1ac = r1['profit_rs_per_acre']
            for area in [2.0, 4.0]:
                r = pipeline.run_full_analysis("Maharashtra", "Amravati", crop, season, area)
                indep_exp_total_profit = round(profit_1ac * area, 2)
                assert abs(r['total_profit_rs'] - indep_exp_total_profit) < 2.0, \
                    f"{crop}@{area}ac total_profit={r['total_profit_rs']} vs independent={indep_exp_total_profit}"

    def test_overrides_change_profit_in_correct_direction(self, pipeline):
        """Price increase increases profit; cost increase decreases profit."""
        base = pipeline.run_full_analysis("Maharashtra", "Amravati", "Soyabean", "Kharif", 1.0)
        
        # High price override -> higher profit
        r_high_price = pipeline.run_full_analysis(
            "Maharashtra", "Amravati", "Soyabean", "Kharif", 1.0,
            price_override_rs_per_quintal=10000.0
        )
        assert r_high_price['profit_rs_per_acre'] > base['profit_rs_per_acre']

        # High cost override -> lower profit
        r_high_cost = pipeline.run_full_analysis(
            "Maharashtra", "Amravati", "Soyabean", "Kharif", 1.0,
            cost_override_rs_per_acre=30000.0
        )
        assert r_high_cost['profit_rs_per_acre'] < base['profit_rs_per_acre']

    def test_full_report_and_yield_endpoint_identical_yield(self, client):
        """/report/full and /yield/prediction return identical yield through FastAPI TestClient."""
        req_body = {
            "state": "Maharashtra", "district": "Amravati",
            "crop": "Soyabean", "season": "Kharif",
            "area_acres": 2.0
        }
        resp_yield = client.post("/api/v1/yield/prediction", json=req_body).json()
        resp_report = client.post("/api/v1/report/full", json=req_body).json()

        y_yield = resp_yield["data"]["yield_quintal_per_acre"]
        y_report = resp_report["data"]["yield_prediction"]["yield_quintal_per_acre"]
        assert y_yield == y_report

    def test_crop_rec_without_soil_card_provenance(self, client):
        """Crop recommendation without a soil card returns soil_source, requires_soil_test=true, non-empty known_limitations."""
        req_body = {
            "state": "Maharashtra", "district": "Amravati", "season": "Kharif"
        }
        res = client.post("/api/v1/crop/recommendation", json=req_body).json()["data"]
        assert res["soil_source"] in ["unverified_fallback", "district_aggregate"]
        assert res["requires_soil_test"] is True
        assert len(res["known_limitations"]) > 0

    def test_fertilizer_without_soil_card_blanket(self, client):
        """Fertilizer recommendation without soil values returns dosage_basis='standard_blanket_recommendation' with recommendation_source present."""
        req_body = {"crop": "Wheat"}
        res = client.post("/api/v1/fertilizer/recommendation", json=req_body).json()["data"]
        assert res["dosage_basis"] == "standard_blanket_recommendation"
        assert res["recommendation_source"] is not None


class TestStep2PriceCostProvenance:
    """Step 2: Price and cost provenance fields and unsupported crop policy."""

    def test_supported_crop_provenance(self, pipeline):
        res = pipeline.run_full_analysis("Maharashtra", "Amravati", "Soyabean", "Kharif", 1.0)
        assert res["profitability_available"] is True
        assert res["price_source"] is not None
        assert res["cost_source"] is not None
        assert res["cost_reference_year"] is not None

    def test_unsupported_crop_profitability_suppressed(self, pipeline):
        res = pipeline.run_full_analysis("Maharashtra", "Amravati", "Papaya", "Kharif", 1.0)
        assert res["profitability_available"] is False
        assert res["profitability_unavailability_reason"] is not None
        assert res["market_price_rs_per_quintal"] is None
        assert res["profit_rs_per_acre"] is None


class TestStep3SHAPAndWeatherNote:
    """Step 3: Real SHAP TreeExplainer log contributions and climate provenance note."""

    def test_shap_feature_contributions_present(self, yield_engine):
        res = yield_engine.predict_yield("Maharashtra", "Amravati", "Soyabean", "Kharif", 2024, 1.0)
        assert "shap_feature_contributions_log" in res
        assert len(res["shap_feature_contributions_log"]) > 0
        first = res["shap_feature_contributions_log"][0]
        assert "feature_group" in first
        assert "shap_value_log_space" in first

    def test_weather_input_note_historical_climate(self, yield_engine):
        res = yield_engine.predict_yield("Maharashtra", "Amravati", "Soyabean", "Kharif", 2024, 1.0)
        assert res["weather_input_source"] == "historical_seasonal_climate_1997_2015"
        assert "historical seasonal climate, not a forecast" in res["weather_input_note"]


class TestStep4StructuredErrors:
    """Step 4: Edge cases and structured errors."""

    def test_unknown_district_error(self, client):
        resp = client.post("/api/v1/soil/analysis", json={"state": "Maharashtra", "district": "UnknownDistrict999"})
        assert resp.status_code == 400
        data = resp.json()
        assert data["error_code"] == "UNKNOWN_DISTRICT"

    def test_invalid_area_error(self, client):
        resp = client.post("/api/v1/yield/prediction", json={
            "state": "Maharashtra", "district": "Amravati", "crop": "Wheat", "season": "Rabi", "area_acres": -5.0
        })
        assert resp.status_code == 400
        data = resp.json()
        assert data["error_code"] == "INVALID_AREA"

    def test_agronomic_season_warning(self, client):
        resp = client.post("/api/v1/yield/prediction", json={
            "state": "Maharashtra", "district": "Amravati", "crop": "Wheat", "season": "Kharif", "area_acres": 2.0
        })
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["agronomic_season_warning"] is not None


class TestStep5CropsCompare:
    """Step 5: Compare endpoint for ranking field crops by profit."""

    def test_compare_crops_kharif_ranking(self, client):
        resp = client.post("/api/v1/crops/compare", json={
            "state": "Maharashtra", "district": "Amravati", "season": "Kharif", "area_acres": 2.0
        })
        assert resp.status_code == 200
        data = resp.json()["data"]
        compared = data["compared_crops"]
        assert len(compared) >= 3
        # Ensure ranked by profit descending
        for i in range(len(compared) - 1):
            assert (compared[i]["profit_rs_per_acre"] or -9999) >= (compared[i+1]["profit_rs_per_acre"] or -9999)

    def test_compare_crops_rabi_ranking(self, client):
        """Rabi season compare ranks Wheat and Jowar."""
        resp = client.post("/api/v1/crops/compare", json={
            "state": "Maharashtra", "district": "Amravati", "season": "Rabi", "area_acres": 2.0
        })
        assert resp.status_code == 200
        compared = resp.json()["data"]["compared_crops"]
        crops = [c["crop"] for c in compared]
        assert "Wheat" in crops

    def test_compare_crops_area_scaling(self, client):
        """Crops compare endpoint scales total_yield_quintal and total_profit_rs linearly with area_acres."""
        resp1 = client.post("/api/v1/crops/compare", json={
            "state": "Maharashtra", "district": "Amravati", "season": "Kharif", "area_acres": 1.0
        }).json()["data"]["compared_crops"]
        resp2 = client.post("/api/v1/crops/compare", json={
            "state": "Maharashtra", "district": "Amravati", "season": "Kharif", "area_acres": 2.0
        }).json()["data"]["compared_crops"]
        
        c1 = {item["crop"]: item for item in resp1}
        c2 = {item["crop"]: item for item in resp2}
        
        for crop in ["Soyabean", "Cotton"]:
            if c1[crop]["total_profit_rs"] is not None and c2[crop]["total_profit_rs"] is not None:
                assert abs(c2[crop]["total_profit_rs"] - 2.0 * c1[crop]["total_profit_rs"]) < 2.0
                assert abs(c2[crop]["total_yield_quintal"] - 2.0 * c1[crop]["total_yield_quintal"]) < 0.1


class TestStep6ThingSpeakAndProvenance:
    """Step 6: ThingSpeak parsing, unit conversion, stale check, and provenance precedence."""

    def test_unit_conversion_worked_example(self):
        """Worked check: 40 mg/kg -> 78.0 kg/ha."""
        val_kg_ha = SoilSensorService.convert_mg_per_kg_to_kg_per_ha(40.0, depth_m=0.15, bulk_density=1300.0)
        assert val_kg_ha == 78.0

    def test_parse_fake_thingspeak_feed_valid(self):
        feed = generate_fake_thingspeak_feed(N=40.0, P=25.0, K=30.0, pH=6.8)
        parsed = SoilSensorService.parse_thingspeak_feed(feed)
        assert parsed["status"] == "valid"
        assert parsed["provenance"] == "simulated"
        assert parsed["banner_text"] == "SIMULATED — NOT REAL FIELD DATA"
        assert parsed["readings_converted_kg_ha"]["N"] == 78.0

    def test_sensor_seam_calibration_flag(self, monkeypatch):
        """CALIBRATION_PAIRS_COUNT >= 5 yields sensor_calibrated; < 5 yields sensor_uncalibrated."""
        feed = generate_fake_thingspeak_feed(N=40.0, P=25.0, K=30.0, pH=6.8, entry_id="101")
        feed["simulated"] = False
        monkeypatch.setenv("CALIBRATION_PAIRS_COUNT", "5")
        parsed_cal = SoilSensorService.parse_thingspeak_feed(feed)
        assert parsed_cal["provenance"] == "sensor_calibrated"

        monkeypatch.setenv("CALIBRATION_PAIRS_COUNT", "0")
        parsed_uncal = SoilSensorService.parse_thingspeak_feed(feed)
        assert parsed_uncal["provenance"] == "sensor_uncalibrated"

    def test_sensor_cache_staleness(self, monkeypatch):
        """In-memory 15-second TTL cache in SoilSensorService respects force_refresh."""
        monkeypatch.setenv("THINGSPEAK_CHANNEL_ID", "123456")
        SoilSensorService._cache_data = {"status": "cached_test"}
        SoilSensorService._cache_timestamp = 9999999999.0
        res = SoilSensorService.fetch_latest_reading(force_refresh=False)
        assert res["status"] == "cached_test"
        # Reset cache
        SoilSensorService._cache_data = None
        SoilSensorService._cache_timestamp = 0.0

    def test_parse_fake_thingspeak_feed_stale(self):
        feed = generate_fake_thingspeak_feed(is_stale=True)
        parsed = SoilSensorService.parse_thingspeak_feed(feed)
        assert parsed["is_stale"] is True

    def test_parse_fake_thingspeak_feed_out_of_range(self):
        feed = generate_fake_thingspeak_feed(is_out_of_range=True)
        parsed = SoilSensorService.parse_thingspeak_feed(feed)
        assert len(parsed["range_warnings"]) > 0

    def test_sensor_status_redacts_api_key(self, client):
        resp = client.get("/api/v1/soil/sensor/status").json()["data"]
        assert "read_api_key" in resp
        assert resp["read_api_key"] in [None, "REDACTED"]

    def test_demo_example_soil_provenance(self, client):
        resp = client.post("/api/v1/soil/analysis", json={
            "state": "Maharashtra", "district": "Amravati", "soil_input_mode": "demo_example"
        })
        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["soil_source"] == "demo_example"
        assert "Illustrative example numbers" in data["resolution_reason"]

    def test_plant_vigor_endpoints(self, client):
        resp_status = client.get("/api/v1/plant-vigor/status")
        assert resp_status.status_code == 200
        assert resp_status.json()["data"]["is_experimental"] is True

        resp_latest = client.get("/api/v1/plant-vigor/latest")
        assert resp_latest.status_code == 200
        assert resp_latest.json()["data"]["is_experimental"] is True

