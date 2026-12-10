import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import compat_shims

from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import uvicorn

from soil_engine import SoilEngine
from crop_recommendation_engine import CropRecommendationEngine
from yield_engine import YieldInferenceEngine
from fertilizer_engine import FertilizerEngine
from agriassist_pipeline import AgriAssistPipeline
from soil_sensor_service import SoilSensorService, PROVENANCE_METADATA
from plant_vigor_service import PlantVigorService
from root_analysis_service import RootAnalysisService

app = FastAPI(
    title="AgriAssist-XAI API",
    description="Explainable-AI agricultural decision support for Maharashtra farmers. All endpoints return bilingual English + Marathi XAI explanations.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

soil_engine = SoilEngine()
crop_rec_engine = CropRecommendationEngine()
yield_engine_inst = YieldInferenceEngine()
fert_engine = FertilizerEngine()
pipeline = AgriAssistPipeline()

VALID_DISTRICTS = [
    'AMRAVATI','AKOLA','AURANGABAD','BEED','BHANDARA','BULDHANA','CHANDRAPUR',
    'DHULE','GADCHIROLI','GONDIA','HINGOLI','JALGAON','JALNA','KOLHAPUR',
    'LATUR','MUMBAI CITY','MUMBAI SUBURBAN','NAGPUR','NANDED','NANDURBAR',
    'NASHIK','OSMANABAD','PALGHAR','PARBHANI','PUNE','RAIGAD','RATNAGIRI',
    'SANGLI','SATARA','SINDHUDURG','SOLAPUR','THANE','WARDHA','WASHIM','YAVATMAL'
]

VALID_CROPS = [
    'Wheat', 'Soyabean', 'Arhar (Tur/Red Gram)(Whole)', 'Cotton', 'Jowar(Sorghum)',
    'papaya', 'rice', 'maize', 'chickpea', 'kidneybeans', 'pigeonpeas', 'mothbeans',
    'mungbean', 'blackgram', 'lentil', 'pomegranate', 'banana', 'mango', 'grapes',
    'watermelon', 'muskmelon', 'apple', 'orange', 'coconut', 'jute', 'coffee'
]

CROP_MR = {
    "Wheat": "Gahu", "Soyabean": "Soyabin",
    "Arhar (Tur/Red Gram)(Whole)": "Tur", "Cotton": "Kapus", "Jowar(Sorghum)": "Jwari",
    "Papaya": "Papai", "Banana": "Keli", "Mango": "Amba"
}

# Structured Error Handler helper
def make_error_response(code: str, msg_en: str, msg_mr: str, status_code: int = 400):
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "error",
            "error_code": code,
            "message_english": msg_en,
            "message_marathi": msg_mr
        }
    )

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    err_str = str(exc)
    if "Encoder Guard Triggered" in err_str:
        return make_error_response(
            "UNKNOWN_CROP",
            f"Encoder Guard: {err_str}",
            "निवडलेले पीक मॉडेल शब्दसंग्रहात नाही. कृपया अधिकृत पीक निवडा.",
            status_code=400
        )
    return make_error_response(
        "INTERNAL_SERVER_ERROR",
        err_str,
        "सर्व्हरमध्ये अंतर्गत त्रुटी आढळली.",
        status_code=500
    )

class SoilAnalysisRequest(BaseModel):
    state: str = Field(..., example="Maharashtra")
    district: str = Field(..., example="Amravati")
    soil_input_mode: Optional[str] = Field("auto", description="manual | sensor_latest | district_aggregate | auto")
    N: Optional[float] = Field(None, example=60.0)
    P: Optional[float] = Field(None, example=42.0)
    K: Optional[float] = Field(None, example=55.0)
    pH: Optional[float] = Field(None, example=6.8)

class CropRecommendationRequest(BaseModel):
    state: str = Field(..., example="Maharashtra")
    district: str = Field(..., example="Amravati")
    season: str = Field(..., example="Kharif")
    soil_input_mode: Optional[str] = Field("auto")
    N: Optional[float] = Field(None)
    P: Optional[float] = Field(None)
    K: Optional[float] = Field(None)
    pH: Optional[float] = Field(None)
    top_k: int = Field(3, ge=1, le=10)

class YieldRequest(BaseModel):
    state: str = Field(..., example="Maharashtra")
    district: str = Field(..., example="Amravati")
    crop: str = Field(..., example="Wheat")
    season: str = Field(..., example="Rabi")
    year: int = Field(2024)
    area_acres: float = Field(2.0)

class FertilizerRecommendationRequest(BaseModel):
    crop: str = Field(..., example="Wheat")
    soil_input_mode: Optional[str] = Field("auto")
    N: Optional[float] = Field(None)
    P: Optional[float] = Field(None)
    K: Optional[float] = Field(None)

class FertilizerCostRequest(BaseModel):
    crop: str = Field(..., example="Wheat")
    area_acres: float = Field(2.0)

class MarketPriceRequest(BaseModel):
    state: str = Field(..., example="Maharashtra")
    district: str = Field(..., example="Amravati")
    crop: str = Field(..., example="Soyabean")
    season: str = Field(..., example="Kharif")

class ProfitabilityRequest(BaseModel):
    state: str = Field(..., example="Maharashtra")
    district: str = Field(..., example="Amravati")
    crop: str = Field(..., example="Soyabean")
    season: str = Field(..., example="Kharif")
    area_acres: float = Field(2.0)

class WhatIfRequest(BaseModel):
    state: str = Field(..., example="Maharashtra")
    district: str = Field(..., example="Amravati")
    crop: str = Field(..., example="Wheat")
    season: str = Field(..., example="Rabi")
    base_area_acres: float = Field(2.0)
    alternate_areas: List[float] = Field([1.0, 3.0, 5.0])
    price_override_rs_per_quintal: Optional[float] = Field(None)
    cost_override_rs_per_acre: Optional[float] = Field(None)

class FullReportRequest(BaseModel):
    state: str = Field(..., example="Maharashtra")
    district: str = Field(..., example="Amravati")
    crop: str = Field(..., example="Soyabean")
    season: str = Field(..., example="Kharif")
    area_acres: float = Field(2.0)
    soil_input_mode: Optional[str] = Field("auto")
    N: Optional[float] = Field(None)
    P: Optional[float] = Field(None)
    K: Optional[float] = Field(None)
    pH: Optional[float] = Field(None)

class CompareCropsRequest(BaseModel):
    state: str = Field(..., example="Maharashtra")
    district: str = Field(..., example="Amravati")
    season: str = Field(..., example="Kharif")
    area_acres: float = Field(2.0)
    soil_input_mode: Optional[str] = Field("auto")
    N: Optional[float] = Field(None)
    P: Optional[float] = Field(None)
    K: Optional[float] = Field(None)
    pH: Optional[float] = Field(None)

def resolve_soil_inputs(mode: str, N: Optional[float], P: Optional[float], K: Optional[float], pH: Optional[float]) -> tuple[Optional[float], Optional[float], Optional[float], Optional[float], str, str]:
    """Precedence Rule: Farmer Manual > Demo Example > Fresh Sensor > District Aggregate > Fallback."""
    if mode == "demo_example":
        return float(N if N is not None else 30.0), float(P if P is not None else 25.0), float(K if K is not None else 20.0), float(pH if pH is not None else 6.8), "demo_example", "Illustrative example numbers, not actual field measurements."

    if N is not None and P is not None and K is not None:
        return float(N), float(P), float(K), float(pH) if pH is not None else 6.8, "farmer_manual", "Farmer provided explicit laboratory test values."
    
    if mode in ["sensor_latest", "auto"]:
        sensor_data = SoilSensorService.fetch_latest_reading()
        if sensor_data.get("status") == "valid" and sensor_data.get("readings_converted_kg_ha"):
            r = sensor_data["readings_converted_kg_ha"]
            if "N" in r and "P" in r and "K" in r:
                prov = sensor_data["provenance"]
                reason = f"Using live sensor reading from {sensor_data.get('device_id')} (age {sensor_data.get('age_hours')}h)."
                return float(r["N"]), float(r["P"]), float(r["K"]), float(r.get("pH", pH or 6.8)), prov, reason

    if mode == "district_aggregate":
        return None, None, None, float(pH) if pH is not None else 6.8, "district_aggregate", "Using district baseline average soil quality index."

    return None, None, None, float(pH) if pH is not None else 6.8, "unverified_fallback", "No manual soil values or active sensor feed available."

@app.get("/api/v1/", tags=["Health"])
def root():
    return {
        "service": "AgriAssist-XAI API",
        "version": "2.0.0",
        "status": "running",
        "docs": "/docs",
        "endpoints": [
            "/api/v1/soil/analysis",
            "/api/v1/soil/sensor/latest",
            "/api/v1/soil/sensor/status",
            "/api/v1/crop/recommendation",
            "/api/v1/crops/compare",
            "/api/v1/yield/prediction",
            "/api/v1/fertilizer/recommendation",
            "/api/v1/fertilizer/cost",
            "/api/v1/market/price",
            "/api/v1/profitability/calculate",
            "/api/v1/scenario/simulate",
            "/api/v1/report/full"
        ]
    }

@app.get("/api/v1/soil/sensor/latest", tags=["Soil Sensor"])
def get_sensor_latest(force_refresh: bool = False):
    return {"status": "success", "data": SoilSensorService.fetch_latest_reading(force_refresh=force_refresh)}

@app.get("/api/v1/soil/sensor/status", tags=["Soil Sensor"])
def get_sensor_status():
    cfg = SoilSensorService.get_config()

    # Hide API Key for Security Compliance
    redacted_key = "REDACTED" if cfg["api_key"] else None

    return {
        "status": "success",
        "data": {
            "is_configured": cfg["is_configured"],
            "channel_id": cfg["channel_id"] or None,
            "read_api_key": redacted_key,
            "stale_after_hours": cfg["stale_hours"],
            "sampling_depth_m": cfg["depth_m"],
            "bulk_density_kg_m3": cfg["bulk_density"],
            "unit_conversion": "1 mg/kg = 1.95 kg/ha"
        }
    }

@app.post("/api/v1/soil/analysis", tags=["Soil"])
def soil_analysis(req: SoilAnalysisRequest):
    if req.district.upper() not in VALID_DISTRICTS:
        return make_error_response(
            "UNKNOWN_DISTRICT",
            f"District '{req.district}' is not recognized for Maharashtra.",
            f"जिल्हा '{req.district}' ओळखला गेला नाही. वैध जिल्हे: Amravati, Nagpur, Akola, Pune इ.",
            status_code=400
        )
    
    n_val, p_val, k_val, ph_val, prov, reason = resolve_soil_inputs(
        req.soil_input_mode or "auto", req.N, req.P, req.K, req.pH
    )

    result = soil_engine.analyze_soil(
        state=req.state, district=req.district,
        N=n_val, P=p_val, K=k_val, pH=ph_val
    )
    result["soil_source"] = prov
    result["resolution_reason"] = reason
    return {"status": "success", "endpoint": "soil_analysis", "data": result}

@app.post("/api/v1/crop/recommendation", tags=["Crop"])
def crop_recommendation(req: CropRecommendationRequest):
    if req.district.upper() not in VALID_DISTRICTS:
        return make_error_response("UNKNOWN_DISTRICT", f"District '{req.district}' invalid.", "अवैध जिल्हा.", status_code=400)

    n_val, p_val, k_val, ph_val, prov, reason = resolve_soil_inputs(
        req.soil_input_mode or "auto", req.N, req.P, req.K, req.pH
    )

    result = crop_rec_engine.recommend_crops(
        state=req.state, district=req.district, season=req.season,
        N=n_val, P=p_val, K=k_val, pH=ph_val, top_k=req.top_k
    )
    result["soil_source"] = prov
    result["scope_label"] = "General suggestion (limited 22-crop model)"
    result["resolution_reason"] = reason
    return {"status": "success", "endpoint": "crop_recommendation", "data": result}

@app.post("/api/v1/crops/compare", tags=["Crop"])
def crops_compare(req: CompareCropsRequest):
    """Step 5: Compare and rank valid regional field crops by verified net profit."""
    if req.district.upper() not in VALID_DISTRICTS:
        return make_error_response("UNKNOWN_DISTRICT", f"District '{req.district}' invalid.", "अवैध जिल्हा.", status_code=400)

    season_t = req.season.strip().title()
    if season_t == "Kharif":
        valid_crops = ["Soyabean", "Cotton", "Arhar (Tur/Red Gram)(Whole)", "Jowar(Sorghum)"]
    elif season_t == "Rabi":
        valid_crops = ["Wheat", "Jowar(Sorghum)"]
    else:
        valid_crops = ["Soyabean", "Cotton", "Wheat", "Arhar (Tur/Red Gram)(Whole)", "Jowar(Sorghum)"]

    n_val, p_val, k_val, ph_val, prov, reason = resolve_soil_inputs(
        req.soil_input_mode or "auto", req.N, req.P, req.K, req.pH
    )

    comparisons = []
    for c in valid_crops:
        p_res = pipeline.run_full_analysis(
            state=req.state, district=req.district, crop=c, season=season_t, area_acres=req.area_acres
        )
        comparisons.append({
            "crop": c,
            "canonical_crop": p_res["canonical_crop"],
            "marathi_name": CROP_MR.get(c, c),
            "yield_quintal_per_acre": p_res["yield_quintal_per_acre"],
            "total_yield_quintal": p_res["total_yield_quintal"],
            "market_price_rs_per_quintal": p_res["market_price_rs_per_quintal"],
            "price_source": p_res["price_source"],
            "cost_c2_rs_per_acre": p_res["cost_c2_rs_per_acre"],
            "cost_source": p_res["cost_source"],
            "cost_reference_year": p_res["cost_reference_year"],
            "profit_rs_per_acre": p_res["profit_rs_per_acre"],
            "total_profit_rs": p_res["total_profit_rs"],
            "roi_percent": p_res["roi_percent"],
            "risk_level": p_res["risk_level"],
            "profitability_available": p_res["profitability_available"]
        })

    # Sort by profit descending
    comparisons.sort(key=lambda x: x["profit_rs_per_acre"] or -999999.0, reverse=True)
    for idx, item in enumerate(comparisons):
        item["rank"] = idx + 1

    return {
        "status": "success",
        "endpoint": "crops_compare",
        "data": {
            "state": req.state,
            "district": req.district,
            "season": season_t,
            "area_acres": req.area_acres,
            "soil_source": prov,
            "soil_resolution_reason": reason,
            "ranking_basis": "Verified Net Profit per Acre (XGBoost Yield + HGB Price + DES C2 Cost)",
            "compared_crops": comparisons
        }
    }

@app.post("/api/v1/yield/prediction", tags=["Yield"])
def yield_prediction(req: YieldRequest):
    if req.district.upper() not in VALID_DISTRICTS:
        return make_error_response("UNKNOWN_DISTRICT", f"District '{req.district}' invalid.", "अवैध जिल्हा.", status_code=400)
    if req.area_acres <= 0 or req.area_acres > 1000:
        return make_error_response("INVALID_AREA", f"Land area {req.area_acres} acres is out of realistic bounds (0.1 to 1000 ac).", "जमीन क्षेत्रफळ १ ते १००० एकर दरम्यान असावे.", status_code=400)
    if req.year < 1990 or req.year > 2100:
        return make_error_response("INVALID_YEAR", f"Year {req.year} is out of bounds.", "वर्ष १९९० ते २१०० दरम्यान असावे.", status_code=400)

    season_warning = None
    if req.crop.title() == "Wheat" and req.season.title() == "Kharif":
        season_warning = "Wheat is traditionally a Rabi crop in Maharashtra. Kharif cultivation may suffer heat/humidity stress."

    result = yield_engine_inst.predict_yield(
        state=req.state, district=req.district,
        crop=req.crop, season=req.season,
        year=req.year, area_acres=req.area_acres
    )
    result["model"] = "XGBoost-Weather-Canonical"
    result["model_log_r2"] = 0.920
    result["agronomic_season_warning"] = season_warning
    result["explanation_english"] = (
        f"Expected yield for {req.crop} in {req.district} ({req.season} {req.year}): "
        f"{result['yield_quintal_per_acre']:.2f} q/acre. Predicted using canonical XGBoost (Log R2=0.920) "
        f"on historical seasonal climate data."
    )
    result["explanation_marathi"] = (
        f"{req.district} jilhyat {req.season} hangamat {CROP_MR.get(req.crop, req.crop)} "
        f"pikache apekshit utpadan {result['yield_quintal_per_acre']:.2f} quintal/ekar ahe."
    )
    return {"status": "success", "endpoint": "yield_prediction", "data": result}

@app.post("/api/v1/fertilizer/recommendation", tags=["Fertilizer"])
def fertilizer_recommendation(req: FertilizerRecommendationRequest):
    n_val, p_val, k_val, _, prov, reason = resolve_soil_inputs(
        req.soil_input_mode or "auto", req.N, req.P, req.K, None
    )
    result = fert_engine.get_agronomic_recommendation(crop=req.crop, N=n_val, P=p_val, K=k_val)
    d = result["recommended_dosage_per_acre"]
    result["soil_source"] = prov
    result["explanation_english"] = (
        f"For {req.crop}: Apply {d['Urea_kg']} kg Urea + {d['DAP_kg']} kg DAP + {d['MOP_kg']} kg MOP per acre."
    )
    result["explanation_marathi"] = (
        f"{CROP_MR.get(req.crop, req.crop)} pikasathi: prati ekar {d['Urea_kg']} kg Urea + "
        f"{d['DAP_kg']} kg DAP + {d['MOP_kg']} kg MOP dyave."
    )
    return {"status": "success", "endpoint": "fertilizer_recommendation", "data": result}

@app.post("/api/v1/fertilizer/cost", tags=["Fertilizer"])
def fertilizer_cost(req: FertilizerCostRequest):
    result = fert_engine.get_financial_cost(crop=req.crop, area_acres=req.area_acres)
    result["explanation_english"] = (
        f"Reference fertilizer cost for {req.crop}: Rs.{result['fertilizer_cost_rs_per_acre']}/acre "
        f"x {req.area_acres} acres = Rs.{result['total_fertilizer_cost_rs']} total."
    )
    result["explanation_marathi"] = (
        f"{CROP_MR.get(req.crop, req.crop)} pika sathi {req.area_acres} ekarvari khatacha "
        f"sandarbh kharch: Rs.{result['total_fertilizer_cost_rs']}."
    )
    return {"status": "success", "endpoint": "fertilizer_cost", "data": result}

@app.post("/api/v1/market/price", tags=["Market"])
def market_price(req: MarketPriceRequest):
    price, price_src = pipeline._predict_market_price(req.state, req.district, req.crop, req.season)
    return {
        "status": "success",
        "endpoint": "market_price",
        "data": {
            "crop": req.crop,
            "state": req.state,
            "district": req.district,
            "season": req.season,
            "predicted_price_rs_per_quintal": round(price, 2),
            "price_source": price_src,
            "model": "HistGradientBoostingRegressor",
            "explanation_english": (
                f"Expected mandi price for {req.crop} in {req.district} ({req.season}): "
                f"Rs.{price:.2f}/quintal [{price_src}]."
            ),
            "explanation_marathi": (
                f"{req.district} madhe {CROP_MR.get(req.crop, req.crop)} cha apekshit bajarabhav: "
                f"Rs.{price:.2f}/quintal."
            )
        }
    }

@app.post("/api/v1/profitability/calculate", tags=["Profitability"])
def profitability(req: ProfitabilityRequest):
    result = pipeline.run_full_analysis(
        state=req.state, district=req.district,
        crop=req.crop, season=req.season,
        area_acres=req.area_acres
    )
    if not result["profitability_available"]:
        return {"status": "success", "endpoint": "profitability", "data": result}

    result["formula_breakdown"] = {
        "revenue_formula": (
            f"{result['yield_quintal_per_acre']} q/ac x Rs.{result['market_price_rs_per_quintal']}/q "
            f"= Rs.{result['revenue_rs_per_acre']}/ac"
        ),
        "profit_formula": (
            f"Rs.{result['revenue_rs_per_acre']}/ac - Rs.{result['cost_c2_rs_per_acre']}/ac (C2) "
            f"= Rs.{result['profit_rs_per_acre']}/ac"
        ),
        "roi_formula": (
            f"(Rs.{result['profit_rs_per_acre']} / Rs.{result['cost_c2_rs_per_acre']}) x 100 "
            f"= {result['roi_percent']}%"
        )
    }
    return {"status": "success", "endpoint": "profitability", "data": result}

@app.post("/api/v1/scenario/simulate", tags=["Scenario"])
def scenario_simulate(req: WhatIfRequest):
    base = pipeline.run_full_analysis(
        req.state, req.district, req.crop, req.season, req.base_area_acres,
        price_override_rs_per_quintal=req.price_override_rs_per_quintal,
        cost_override_rs_per_acre=req.cost_override_rs_per_acre
    )
    scenarios = []
    for alt_area in req.alternate_areas:
        alt = pipeline.run_full_analysis(
            req.state, req.district, req.crop, req.season, alt_area,
            price_override_rs_per_quintal=req.price_override_rs_per_quintal,
            cost_override_rs_per_acre=req.cost_override_rs_per_acre
        )
        if alt["profitability_available"]:
            scenarios.append({
                "area_acres": alt_area,
                "total_yield_quintal": alt["total_yield_quintal"],
                "total_revenue_rs": alt["total_revenue_rs"],
                "total_cost_rs": alt["total_cost_rs"],
                "total_profit_rs": alt["total_profit_rs"],
                "roi_percent": alt["roi_percent"],
                "delta_profit_vs_base_rs": round(alt["total_profit_rs"] - (base["total_profit_rs"] or 0.0), 2),
                "risk_level": alt["risk_level"]
            })
    best = max(scenarios, key=lambda s: s["total_profit_rs"]) if scenarios else None
    return {
        "status": "success",
        "endpoint": "scenario_simulate",
        "data": {
            "crop": req.crop,
            "base_area_acres": req.base_area_acres,
            "base_scenario": {
                "total_profit_rs": base.get("total_profit_rs"),
                "roi_percent": base.get("roi_percent"),
                "risk_level": base.get("risk_level")
            },
            "alternate_scenarios": scenarios,
            "optimal_area_acres": best["area_acres"] if best else req.base_area_acres,
            "explanation_english": (
                f"For {req.crop} in {req.district}, highest profit scenario is "
                f"{best['area_acres']} acres (Rs.{best['total_profit_rs']:.0f} total profit)." if best else "Profitability not available for this crop."
            ),
            "explanation_marathi": (
                f"{req.district} madhe {CROP_MR.get(req.crop, req.crop)} pika sathi "
                f"{best['area_acres']} ekar khetre sarvadhik nafa." if best else "या पिकासाठी नफा अंदाज उपलब्ध नाही."
            )
        }
    }

@app.post("/api/v1/report/full", tags=["Report"])
def full_report(req: FullReportRequest):
    if req.district.upper() not in VALID_DISTRICTS:
        return make_error_response("UNKNOWN_DISTRICT", f"District '{req.district}' invalid.", "अवैध जिल्हा.", status_code=400)

    n_val, p_val, k_val, ph_val, prov, reason = resolve_soil_inputs(
        req.soil_input_mode or "auto", req.N, req.P, req.K, req.pH
    )

    soil = soil_engine.analyze_soil(req.state, req.district, n_val, p_val, k_val, ph_val)
    soil["soil_source"] = prov
    soil["resolution_reason"] = reason

    crops = crop_rec_engine.recommend_crops(
        req.state, req.district, req.season, n_val, p_val, k_val, ph_val, top_k=3
    )

    yield_r = yield_engine_inst.predict_yield(
        req.state, req.district, req.crop, req.season, 2024, req.area_acres
    )
    fert_agro = fert_engine.get_agronomic_recommendation(
        req.crop, N=n_val, P=p_val, K=k_val
    )
    fert_cost_r = fert_engine.get_financial_cost(req.crop, req.area_acres)
    profit = pipeline.run_full_analysis(req.state, req.district, req.crop, req.season, req.area_acres)

    alt_areas = sorted({req.area_acres * 2, req.area_acres * 3} - {req.area_acres})
    alt_results = [
        pipeline.run_full_analysis(req.state, req.district, req.crop, req.season, a)
        for a in alt_areas
    ]

    return {
        "status": "success",
        "endpoint": "full_report",
        "data": {
            "request_summary": {
                "state": req.state, "district": req.district,
                "crop": req.crop, "season": req.season, "area_acres": req.area_acres
            },
            "soil_analysis": soil,
            "crop_recommendation": crops,
            "yield_prediction": yield_r,
            "agronomic_nutrient_plan": fert_agro,
            "financial_fertilizer_cost": fert_cost_r,
            "profitability": profit,
            "what_if_scenarios": [
                {
                    "area_acres": r["area_acres"],
                    "total_profit_rs": r["total_profit_rs"],
                    "roi_percent": r["roi_percent"],
                    "risk_level": r["risk_level"]
                }
                for r in alt_results
            ],
            "plant_vigor_index": PlantVigorService.get_latest_vigor()
        }
    }

@app.get("/api/v1/plant-vigor/status", tags=["Plant Vigor"])
def plant_vigor_status():
    return PlantVigorService.get_status()

@app.get("/api/v1/plant-vigor/latest", tags=["Plant Vigor"])
def plant_vigor_latest(force_refresh: bool = False):
    return PlantVigorService.get_latest_vigor(force_refresh=force_refresh)

class RootAnalysisRequest(BaseModel):
    red: int = Field(240, description="Red optical reflection intensity (0-255)")
    green: int = Field(240, description="Green optical reflection intensity (0-255)")
    blue: int = Field(240, description="Blue optical reflection intensity (0-255)")
    clear: int = Field(4800, description="Clear channel ambient brightness (0-10000)")
    baseline_clear: Optional[int] = Field(5000, description="Healthy root baseline clear intensity")

@app.post("/api/v1/root-analysis", tags=["Root Health Diagnostics"])
def evaluate_root_analysis(req: RootAnalysisRequest):
    root_service = RootAnalysisService(healthy_baseline_clear=req.baseline_clear or 5000)
    return root_service.evaluate_root_health(
        red=req.red,
        green=req.green,
        blue=req.blue,
        clear=req.clear,
        baseline_clear=req.baseline_clear
    )

@app.get("/api/v1/root-analysis/live", tags=["Root Health Diagnostics"])
def evaluate_root_analysis_live(force_refresh: bool = False, baseline_clear: Optional[int] = None):
    root_service = RootAnalysisService(healthy_baseline_clear=baseline_clear or 5000)
    return root_service.evaluate_from_thingspeak(
        force_refresh=force_refresh,
        baseline_clear=baseline_clear
    )

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

dist_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist")
if os.path.exists(dist_path):
    # Serve static assets (JS, CSS, images) without hijacking API routes
    app.mount("/assets", StaticFiles(directory=os.path.join(dist_path, "assets")), name="assets")

    @app.get("/favicon.ico", include_in_schema=False)
    async def favicon():
        favicon_path = os.path.join(dist_path, "favicon.ico")
        if os.path.exists(favicon_path):
            return FileResponse(favicon_path)
        return Response(status_code=204)

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa_catch_all(full_path: str):
        """Serve index.html for all non-API GET requests (SPA routing)."""
        # Don't intercept API or docs routes
        if full_path.startswith("api/") or full_path in ("docs", "redoc", "openapi.json"):
            raise HTTPException(status_code=404, detail="Not found")
        return FileResponse(os.path.join(dist_path, "index.html"))

if __name__ == "__main__":
    uvicorn.run("api.app:app", host="0.0.0.0", port=8000, reload=True)

