// ─── Request types ─────────────────────────────────────────────────
export interface InputParams {
  state: string
  district: string
  season: string
  year: number
  area_acres: number
  crop?: string
  soil_input_mode?: 'manual' | 'sensor_latest' | 'district_aggregate' | 'auto' | 'demo_example'
  N?: number | null
  P?: number | null
  K?: number | null
  pH?: number | null
  is_demo_values?: boolean
}

// ─── Plant Vigor Index (RGB Proxy) ──────────────────────────────────
export interface PlantVigorData {
  R?: number
  G?: number
  B?: number
  clear?: number
  exg?: number
  vigor_index_experimental?: number | null
  vigor_tier?: 'GOOD' | 'MODERATE' | 'BAD' | null
  is_experimental: boolean
  is_configured?: boolean
  is_stale?: boolean
  is_simulated?: boolean
  confidence_grade?: string
  warning_english?: string
  warning_marathi?: string
  badge_color?: string
}

// ─── Crop recommendation ────────────────────────────────────────────
export interface CropRecommendation {
  rank: number
  crop_raw_name: string
  crop_canonical_name: string
  crop_marathi_name: string
  confidence_score: number
  confidence_percent: number
}

export interface CropRecommendationData {
  state: string
  district: string
  season: string
  soil_source: string
  scope_label?: string
  requires_soil_test: boolean
  confidence_grade: string
  confidence_warning: string | null
  humidity_source: string
  humidity_is_estimated: boolean
  out_of_coverage: boolean
  inputs_evaluated: { N_kg_ha: number; P_kg_ha: number; K_kg_ha: number; pH: number; temperature_C: number; humidity_percent: number; rainfall_mm: number }
  recommendations: CropRecommendation[]
  feature_importance_breakdown: Record<string, number>
  known_limitations: string | null
  explanation_english: string
  explanation_marathi: string
}

// ─── Crop Compare Data ──────────────────────────────────────────────
export interface ComparedCropItem {
  rank: number
  crop: string
  canonical_crop: string
  marathi_name: string
  yield_quintal_per_acre: number
  total_yield_quintal: number
  market_price_rs_per_quintal: number | null
  price_source: string | null
  cost_c2_rs_per_acre: number | null
  cost_source: string | null
  cost_reference_year: number | null
  profit_rs_per_acre: number | null
  total_profit_rs: number | null
  roi_percent: number | null
  risk_level: string
  profitability_available: boolean
}

export interface CropsCompareData {
  state: string
  district: string
  season: string
  area_acres: number
  soil_source: string
  soil_resolution_reason: string
  ranking_basis: string
  compared_crops: ComparedCropItem[]
}

// ─── SHAP & Yield ─────────────────────────────────────────────────
export interface ShapContribution {
  feature_group: string
  shap_value_log_space: number
  impact: string
  impact_marathi: string
}

export interface YieldData {
  crop: string
  state: string
  district: string
  season: string
  year: number
  area_acres: number
  yield_quintal_per_acre: number
  total_yield_quintal: number
  humidity_is_estimated?: boolean
  humidity_source?: string
  weather_input_source?: string
  weather_input_note?: string
  weather_input_note_marathi?: string
  shap_feature_contributions_log?: ShapContribution[]
  shap_explanation_note?: string
  model: string
  model_log_r2: number
  agronomic_season_warning?: string | null
  explanation_english: string
  explanation_marathi: string
}

// ─── Fertilizer agronomic ───────────────────────────────────────────
export interface FertilizerAgroData {
  crop: string
  fertilizer_engine_type: string
  dosage_basis: string
  recommendation_source: string
  confidence_warning: string | null
  target_npk_per_acre_kg: { N: number; P: number; K: number }
  recommended_dosage_per_acre: { Urea_kg: number; DAP_kg: number; MOP_kg: number }
  application_timing_english: string
  application_timing_marathi: string
  explanation_english: string
  explanation_marathi: string
}

// ─── Fertilizer cost ────────────────────────────────────────────────
export interface FertilizerCostData {
  crop: string
  area_acres: number
  fertilizer_cost_rs_per_acre: number
  total_fertilizer_cost_rs: number
  explanation_english: string
  explanation_marathi: string
}

// ─── Profitability ──────────────────────────────────────────────────
export interface ProfitabilityData {
  crop: string
  state: string
  district: string
  season: string
  area_acres: number
  yield_quintal_per_acre: number
  total_yield_quintal: number
  profitability_available: boolean
  profitability_unavailability_reason?: string | null
  market_price_rs_per_quintal: number | null
  price_source?: string | null
  revenue_rs_per_acre: number | null
  total_revenue_rs: number | null
  cost_c2_rs_per_acre: number | null
  cost_source?: string | null
  cost_reference_year?: number | null
  total_cost_rs: number | null
  profit_rs_per_acre: number | null
  total_profit_rs: number | null
  roi_percent: number | null
  risk_level: string
  formula_breakdown?: { revenue_formula: string; profit_formula: string; roi_formula: string }
  explanation_marathi?: string
}

// ─── Soil ───────────────────────────────────────────────────────────
export interface SoilData {
  state: string
  district: string
  soil_source: string
  confidence_grade: string
  confidence_warning: string | null
  out_of_coverage: boolean
  soil_quality_index: number
  quality_class: string
  inputs_analyzed: { N_kg_ha: number; P_kg_ha: number; K_kg_ha: number; pH: number } | null
  suggestions_english: string[]
  suggestions_marathi: string[]
}

// ─── Soil Sensor Status ─────────────────────────────────────────────
export interface SensorLatestData {
  status: string
  message?: string
  device_id?: string
  created_at_utc?: string
  age_hours?: number
  is_stale?: boolean
  provenance?: string
  confidence_grade?: string
  warning_english?: string
  warning_marathi?: string
  badge_color?: string
  banner_text?: string | null
  readings_raw?: Record<string, number>
  readings_converted_kg_ha?: Record<string, number>
  range_warnings?: string[]
}

// ─── What-if scenario ───────────────────────────────────────────────
export interface ScenarioResult {
  area_acres: number
  total_yield_quintal: number
  total_revenue_rs: number
  total_cost_rs: number
  total_profit_rs: number
  roi_percent: number
  delta_profit_vs_base_rs: number
  risk_level: string
}

export interface ScenarioData {
  crop: string
  base_area_acres: number
  base_scenario: { total_profit_rs: number | null; roi_percent: number | null; risk_level: string }
  alternate_scenarios: ScenarioResult[]
  optimal_area_acres: number
  explanation_english: string
  explanation_marathi: string
}

// ─── Full report ────────────────────────────────────────────────────
export interface FullReportData {
  request_summary: { state: string; district: string; crop: string; season: string; area_acres: number }
  soil_analysis: SoilData
  crop_recommendation: CropRecommendationData
  yield_prediction: YieldData
  agronomic_nutrient_plan: FertilizerAgroData
  financial_fertilizer_cost: FertilizerCostData
  profitability: ProfitabilityData
  what_if_scenarios: ScenarioResult[]
  plant_vigor_index?: { status: string; data: PlantVigorData }
  narrative_english?: string
  narrative_marathi?: string
}

export interface ApiResponse<T> { status: string; endpoint: string; data: T }

// ─── Root Health Diagnostics (GY-33 RGB Sensor) ───────────────────────
export interface RootAnalysisParams {
  red: number
  green: number
  blue: number
  clear: number
  baseline_clear?: number
}

export interface RootAnalysisData {
  status_code: 'NOMINAL_HEALTHY' | 'WARNING_STRESS' | 'CRITICAL_ALERT'
  hex_code: string
  rgb: { R: number; G: number; B: number; clear: number }
  baseline_clear: number
  brightness_pct: number
  health_grade_en: string
  health_grade_mr: string
  color_state_en: string
  color_state_mr: string
  status_text_en: string
  status_text_mr: string
  diagnosis_en: string
  diagnosis_mr: string
  remediation_en: string
  remediation_mr: string
  badge_color: string
  sensor_info: {
    sensor_module: string
    interface: string
    recommended_distance_mm: string
    ambient_shield_required: boolean
  }
}

export interface LiveRootAnalysisData {
  status: string
  message?: string
  device_id?: string
  created_at_utc?: string
  age_hours?: number
  root_health: RootAnalysisData | null
  soil_npk_ph?: {
    readings_raw?: Record<string, number>
    readings_converted_kg_ha?: Record<string, number>
    ph_estimation?: {
      base_ph: number
      adjusted_ph: number
      delta: number
      npk_mg_kg: { N: number; P: number; K: number }
      source: string
      reason_en: string
    } | null
  }
}
