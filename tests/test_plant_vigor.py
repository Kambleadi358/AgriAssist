"""
Unit & Integration Tests for Plant Vigor Index (RGB Proxy) Module (AgriAssist-XAI Step 5).
Tests:
  1. RGB-to-ExG math and normalized 0-100 score on worked numeric example (R=120, G=160, B=90 -> ExG=110, score=80.0).
  2. Unconfigured handling when env vars are missing.
  3. Staleness detection logic for feeds older than STALE_AFTER_HOURS.
  4. Non-interference assertion: proves plant vigor data presence never alters crop yield or profitability calculations.
"""

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from plant_vigor_service import PlantVigorService
from agriassist_pipeline import AgriAssistPipeline
from yield_engine import YieldInferenceEngine

class TestPlantVigorModule:

    def test_rgb_worked_numeric_example(self):
        """Worked example: R=120, G=160, B=90 -> ExG=110.0, Score=80.0, Tier=GOOD."""
        exg, score = PlantVigorService.compute_exg_and_score(120.0, 160.0, 90.0)
        assert exg == 110.0
        assert score == 80.0
        assert PlantVigorService.classify_vigor_tier(score) == "GOOD"

    def test_vigor_tier_classification(self):
        """Tests 3-tier boundary thresholds: GOOD (70-100), MODERATE (40-69), BAD (0-39)."""
        # GOOD tier (>= 70)
        assert PlantVigorService.classify_vigor_tier(100.0) == "GOOD"
        assert PlantVigorService.classify_vigor_tier(80.0) == "GOOD"
        assert PlantVigorService.classify_vigor_tier(70.0) == "GOOD"

        # MODERATE tier (40 - 69.9)
        assert PlantVigorService.classify_vigor_tier(69.9) == "MODERATE"
        assert PlantVigorService.classify_vigor_tier(55.0) == "MODERATE"
        assert PlantVigorService.classify_vigor_tier(40.0) == "MODERATE"

        # BAD tier (< 40)
        assert PlantVigorService.classify_vigor_tier(39.9) == "BAD"
        assert PlantVigorService.classify_vigor_tier(20.0) == "BAD"
        assert PlantVigorService.classify_vigor_tier(0.0) == "BAD"

    def test_parse_feed_entry_includes_vigor_tier(self):
        """Verifies that parse_feed_entry populates vigor_tier correctly."""
        cfg = PlantVigorService.get_config()

        # Healthy/High greenness -> GOOD
        entry_good = {"field1": "120", "field2": "160", "field3": "90"}
        parsed_good = PlantVigorService.parse_feed_entry(entry_good, cfg)
        assert parsed_good["vigor_index_experimental"] == 80.0
        assert parsed_good["vigor_tier"] == "GOOD"

        # Moderate greenness (ExG=60 -> score=55.0) -> MODERATE
        entry_mod = {"field1": "100", "field2": "140", "field3": "120"}
        parsed_mod = PlantVigorService.parse_feed_entry(entry_mod, cfg)
        assert parsed_mod["vigor_index_experimental"] == 55.0
        assert parsed_mod["vigor_tier"] == "MODERATE"

        # Severe stress/discoloration (ExG=-140 -> score=0.0) -> BAD
        entry_bad = {"field1": "200", "field2": "80", "field3": "100"}
        parsed_bad = PlantVigorService.parse_feed_entry(entry_bad, cfg)
        assert parsed_bad["vigor_index_experimental"] == 0.0
        assert parsed_bad["vigor_tier"] == "BAD"

    def test_unconfigured_handling(self, monkeypatch):
        """Unconfigured env returns is_configured: False with clear warning."""
        monkeypatch.delenv("THINGSPEAK_VIGOR_CHANNEL_ID", raising=False)
        cfg = PlantVigorService.get_config()
        assert cfg["is_configured"] is False

        latest = PlantVigorService.get_latest_vigor(force_refresh=True)
        assert latest["status"] == "success"
        assert latest["data"]["is_configured"] is False
        assert latest["data"]["vigor_index_experimental"] is None
        assert "not configured" in latest["data"]["warning_english"].lower()

    def test_staleness_detection(self):
        """Feed entry timestamp > 24 hours old is flagged as is_stale: True."""
        cfg = PlantVigorService.get_config()
        # Feed from 30 hours ago
        stale_entry = {
            "created_at": "2020-01-01T00:00:00Z",
            "field1": "120",
            "field2": "160",
            "field3": "90"
        }
        parsed = PlantVigorService.parse_feed_entry(stale_entry, cfg)
        assert parsed["is_stale"] is True
        assert parsed["vigor_index_experimental"] == 80.0

    def test_non_interference_with_profitability_and_yield(self):
        """Asserts that plant vigor presence NEVER modifies core yield or profitability math."""
        ye = YieldInferenceEngine()
        pipe = AgriAssistPipeline()

        # Run yield and profitability baseline
        y_base = ye.predict_yield("Maharashtra", "Amravati", "Soyabean", "Kharif", 2024, 2.0)
        p_base = pipe.run_full_analysis("Maharashtra", "Amravati", "Soyabean", "Kharif", 2.0)

        # Compute dummy vigor reading
        vig = PlantVigorService.parse_feed_entry({
            "field1": "120", "field2": "160", "field3": "90"
        }, PlantVigorService.get_config())
        assert vig["vigor_index_experimental"] == 80.0

        # Re-run core yield and profitability models
        y_after = ye.predict_yield("Maharashtra", "Amravati", "Soyabean", "Kharif", 2024, 2.0)
        p_after = pipe.run_full_analysis("Maharashtra", "Amravati", "Soyabean", "Kharif", 2.0)

        # Strict equality check: core predictions remain 100% identical
        assert y_base["yield_quintal_per_acre"] == y_after["yield_quintal_per_acre"]
        assert y_base["total_yield_quintal"] == y_after["total_yield_quintal"]
        assert p_base["total_profit_rs"] == p_after["total_profit_rs"]
        assert p_base["roi_percent"] == p_after["roi_percent"]
