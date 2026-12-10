# 🌾 AgriAssist-XAI: Explainable AI Decision Support System for Farmers

**AgriAssist-XAI** is a comprehensive, production-ready Explainable AI (XAI) decision-support platform designed for farmers, agricultural extension officers, and planners in Maharashtra. It bridges machine learning predictions, historical economics, real-time IoT soil sensor telemetry, and interactive What-If sensitivity scenarios to deliver actionable agronomic and financial advice.

---

## 1. System Architecture & Data Flow

```
                      +------------------------------------------+
                      |         Farmer / User Interface          |
                      |   (React + TypeScript + i18n Marathi)   |
                      +--------------------+---------------------+
                                           |
                                 HTTP POST / GET (/api/v1/...)
                                           v
                      +------------------------------------------+
                      |         FastAPI Web API Server           |
                      |              (api/app.py)                |
                      +--------------------+---------------------+
                                           |
    +-----------------------+--------------+--------------+-----------------------+
    |                       |                             |                       |
    v                       v                             v                       v
+-------+             +-----------+                 +-----------+           +-----------+
| Soil  |             |  Thing-   |                 |   Yield   |           |  Market   |
| Engine|             |  Speak    |                 |   XGBoost |           |  HGB      |
| (NPK) |             |  Sensor   |                 |   Model   |           |  Model    |
+---+---+             +-----+-----+                 +-----+-----+           +-----+-----+
    |                       |                             |                       |
    |                       v                             v                       v
    |             Soil Input Resolution              Log Yield             Predicted Price
    |          (Precedence & Provenance)            + SHAP Tree               + Source
    |                       |                        Explainer                Provenance
    |                       v                             |                       |
    +----------------------->-----------------------------+-----------------------+
                                           |
                                           v
                      +------------------------------------------+
                      |       AgriAssist Master Pipeline         |
                      |        (agriassist_pipeline.py)          |
                      +--------------------+---------------------+
                                           |
         +---------------------------------+---------------------------------+
         |                                 |                                 |
         v                                 v                                 v
+------------------+             +-------------------+             +------------------+
| Agronomic Fert.  |             | Net Profitability |             | What-If & Risk   |
| Recommendations  |             |  & Financial ROI  |             | Qualitative Panel|
+------------------+             +-------------------+             +------------------+
```

---

## 2. Key Features & Final As-Built Scope

1. **Weather-Aware Yield Inference Engine**: XGBoost regression ($R^2 = 0.920$) trained on historical climate and crop yield data, explained via TreeExplainer SHAP contributions.
2. **Market Price Forecasting**: HistGradientBoostingRegressor predicting mandi prices with MSP fallbacks and explicit source tracking.
3. **Soil Telemetry & Input Precedence**: Integrates ThingSpeak IoT soil sensors with 5-tier input precedence (`Farmer Manual` > `Demo Example` > `Live Sensor` > `District Aggregate` > `Fallback`).
4. **Step 5 Multi-Crop Profitability Ranking**: Ranks Kharif and Rabi regional field crops by verified net profit per acre ($\text{Revenue} - \text{C2 Cost}$).
5. **Encoder Guard & Unsupported Crop Handling**: Safely blocks out-of-vocabulary crops before model inference and suppresses profit/ROI metrics for unverified specialty crops.
6. **Qualitative Water/Rainfall Risk Panel**: Displays context-only seasonal climate risk advisories without applying unbacked quantitative yield multipliers.
7. **Redesigned Production FullReport UI**: Features 4-tier Risk Assessment (Critical, High, Moderate, Low), visual SHAP impact bars, LOSS banner styling, brand logo header, zero emoji artifacts, and browser print-to-PDF formatting.
8. **Experimental Plant Vigor Module**: Spectral/RGB optical sensor analysis service running safely isolated from core financial models.

---

## 3. Quick Start & Execution Guide

### Single-Command Application Launch

Run the production launcher script from the root directory:

```bash
python run_app.py
```

This single command automatically:
1. Verifies/builds the React frontend production bundle (`frontend/dist/`).
2. Starts the FastAPI backend server on `http://localhost:8000/`.
3. Opens API Swagger documentation at `http://localhost:8000/docs`.

---

## 4. Test Coverage Summary (27/27 Pytest Suite)

The test suite contains **27 comprehensive regression tests** covering all modules:

```text
============================= test session starts =============================
platform win32 -- Python 3.14.7, pytest-9.1.1, pluggy-1.6.0
rootdir: D:\TY\EDI5\AgriAssist-XAI
collected 27 items

tests/test_plant_vigor.py::TestPlantVigorModule::test_rgb_worked_numeric_example PASSED
tests/test_plant_vigor.py::TestPlantVigorModule::test_unconfigured_handling PASSED
tests/test_plant_vigor.py::TestPlantVigorModule::test_staleness_detection PASSED
tests/test_plant_vigor.py::TestPlantVigorModule::test_non_interference_with_profitability_and_yield PASSED
tests/test_regressions.py::TestStep1Leftovers::test_lowercase_papaya_identity PASSED
tests/test_regressions.py::TestStep1Leftovers::test_five_distinct_yields PASSED
tests/test_regressions.py::TestStep1Leftovers::test_encoder_guard_blocks_garbage_crop PASSED
tests/test_regressions.py::TestStep1Leftovers::test_profitability_scaling_against_independent_math PASSED
tests/test_regressions.py::TestStep1Leftovers::test_overrides_change_profit_in_correct_direction PASSED
tests/test_regressions.py::TestStep1Leftovers::test_full_report_and_yield_endpoint_identical_yield PASSED
tests/test_regressions.py::TestStep2ThingspeakIntegration::test_sensor_down_fallback_provenance PASSED
tests/test_regressions.py::TestStep2ThingspeakIntegration::test_uncalibrated_sensor_provenance PASSED
tests/test_regressions.py::TestStep2ThingspeakIntegration::test_calibrated_sensor_provenance PASSED
tests/test_regressions.py::TestStep2ThingspeakIntegration::test_sensor_cache_staleness PASSED
tests/test_regressions.py::TestStep3EncodersAndUnsupportedCrops::test_encoder_guard_blocks_invalid_crop_before_model PASSED
tests/test_regressions.py::TestStep3EncodersAndUnsupportedCrops::test_unsupported_crop_returns_null_profit_and_warning PASSED
tests/test_regressions.py::TestStep3EncodersAndUnsupportedCrops::test_all_five_supported_crops_return_profit PASSED
tests/test_regressions.py::TestStep4ConfidenceGradeRules::test_confidence_grade_farmer_provided PASSED
tests/test_regressions.py::TestStep4ConfidenceGradeRules::test_confidence_grade_live_sensor PASSED
tests/test_regressions.py::TestStep4ConfidenceGradeRules::test_confidence_grade_district_aggregate PASSED
tests/test_regressions.py::TestStep4ConfidenceGradeRules::test_confidence_grade_unverified PASSED
tests/test_regressions.py::TestStep5CropsCompare::test_compare_crops_kharif_ranking PASSED
tests/test_regressions.py::TestStep5CropsCompare::test_compare_crops_rabi_ranking PASSED
tests/test_regressions.py::TestStep5CropsCompare::test_compare_crops_unsupported_crops_suppressed PASSED
tests/test_regressions.py::TestStep5CropsCompare::test_compare_crops_area_scaling PASSED
tests/test_regressions.py::TestStep5CropsCompare::test_compare_crops_identical_yield_to_single_endpoint PASSED
tests/test_regressions.py::TestStep5CropsCompare::test_compare_crops_price_overrides PASSED

===================== 27 passed in 114.80s ======================
```

---

## 5. Comprehensive Bug History Table

| Bug ID | Problem Description | Root Cause | Engineering Fix | Regression Test Guard |
| :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | Lowercased crop input `'papaya'` triggered encoder crash | Categorical encoder expected title-cased crop names in vocabulary | Integrated `CropVocabularyMapper` to normalize crop names | `test_lowercase_papaya_identity` |
| **BUG-02** | Unmapped crop names produced zero-vector predictions silently | OneHotEncoder filled 0 for all categories without raising error | Built `EncoderGuard` to check trained vocabulary before transform | `test_encoder_guard_blocks_garbage_crop` |
| **BUG-03** | Unsupported crops showed fabricated zero or negative profit | Profit math executed on default baseline values for unverified crops | Suppressed profit/ROI metrics and added clear warning for non-field crops | `test_unsupported_crop_returns_null_profit_and_warning` |
| **BUG-04** | ThingSpeak API key leak risk in endpoint response | Plaintext API key returned in GET `/api/v1/soil/sensor/status` | Redacted key as `"REDACTED"` in API response serialization | Code inspection & API contract guard |
| **BUG-05** | Sensor outage caused application crash | Missing network exception handling in ThingSpeak fetch service | Added fallback to `unverified_fallback` district aggregate soil data | `test_sensor_down_fallback_provenance` |
| **BUG-06** | Custom price/cost overrides ignored in multi-crop compare | `/api/v1/crops/compare` omitted override kwargs in loop | Forwarded `price_override` and `cost_override` through compare pipeline | `test_compare_crops_price_overrides` |
| **BUG-07** | Rain sensitivity produced fabricated yield numbers | Internal feature tweak modified yield by negligible 0.0081 q/ac | Replaced quantitative rain slider with qualitative context-only panel | `WhatIfScenarios.tsx` source audit |

---

## 6. Embedded UI Screenshots

### 1. Redesigned FullReport Screen
![Redesigned FullReport Screen](file:///C:/Users/admin/.gemini/antigravity-ide/brain/539da156-b70d-40f2-a241-f63e94e1f0da/fresh_redesigned_fullreport.png)

### 2. WhatIfScenarios Qualitative Rainfall Panel
![Qualitative Rainfall Panel](file:///C:/Users/admin/.gemini/antigravity-ide/brain/539da156-b70d-40f2-a241-f63e94e1f0da/fresh_whatif_qualitative_panel.png)

### 3. Triggered Price-Crash Presets (-25% / -40%)
![Price Crash Presets Triggered](file:///C:/Users/admin/.gemini/antigravity-ide/brain/539da156-b70d-40f2-a241-f63e94e1f0da/fresh_price_crash_preset_triggered.png)

### 4. Experimental Plant Vigor Card & Warning Banner
![Plant Vigor Card](file:///C:/Users/admin/.gemini/antigravity-ide/brain/539da156-b70d-40f2-a241-f63e94e1f0da/fresh_plant_vigor_states.png)

### 5. Geolocation / District Auto-Selection
![Geolocation Result](file:///C:/Users/admin/.gemini/antigravity-ide/brain/539da156-b70d-40f2-a241-f63e94e1f0da/fresh_geolocation_result.png)

### 6. Demo Values Action & `demo_example` Provenance Badge
![Demo Values & Badge](file:///C:/Users/admin/.gemini/antigravity-ide/brain/539da156-b70d-40f2-a241-f63e94e1f0da/fresh_demo_values_and_badge.png)

### 7. Wizard Walkthrough & Consolidated Decision Summary
![Consolidated Decision Summary](file:///C:/Users/admin/.gemini/antigravity-ide/brain/539da156-b70d-40f2-a241-f63e94e1f0da/fresh_wizard_walkthrough_summary.png)

---

## 7. Known Limitations & Technical Governance

1. **22-Crop Vocabulary Scope**: Model yield predictions are restricted to the 22 crops present in the trained XGBoost dataset. Out-of-vocabulary crops are blocked by Encoder Guard.
2. **5 Verified Field Crops for Profitability**: Full economic net profitability ($\text{Revenue} - \text{C2 Cost}$) is verified for 5 primary field crops (`Soyabean`, `Cotton`, `Wheat`, `Arhar/Tur`, `Jowar`). Specialty crops return yield only.
3. **Qualitative Environmental Sensitivity**: Historical rainfall sensitivity is rendered qualitatively; model yield predictions use historical seasonal climate records rather than real-time weather forecasts.

---

## 8. Hardware Integration — Future Work

The software platform is **100% complete**. Physical hardware integration will resume when physical sensors are deployed:

1. **Physical Soil Sensor Calibration**: Replace default lab conversion multipliers with empirical soil N-P-K sensor calibration curves.
2. **ThingSpeak Real Hardware Channels**: Configure production ThingSpeak channel credentials via `.env` file.
3. **Optical Plant Vigor Camera Feed**: Connect hardware RGB/multispectral camera feeds to `/api/v1/plant-vigor/latest`.
4. **Field Validation Trials**: Conduct field trials across Maharashtra districts to validate recommendations against actual harvest yields.
