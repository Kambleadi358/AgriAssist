import type {
  CropRecommendationData, CropsCompareData, FullReportData,
  PlantVigorData, RootAnalysisData, LiveRootAnalysisData, ScenarioData, SensorLatestData
} from './types'

const BASE = '' // Vite dev proxy forwards /api → localhost:8000

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText, message_english: res.statusText }))
    throw new Error(err.message_english ?? err.detail ?? `HTTP ${res.status}`)
  }
  const json = await res.json()
  return (json && typeof json === 'object' && 'data' in json && json.data !== undefined ? json.data : json) as T
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  const json = await res.json()
  return (json && typeof json === 'object' && 'data' in json && json.data !== undefined ? json.data : json) as T
}

/** Step 1: get ranked crop recommendations (22-crop model) */
export function fetchCropRecommendation(params: {
  state: string; district: string; season: string
  soil_input_mode?: string
  N?: number | null; P?: number | null; K?: number | null; pH?: number | null
  top_k?: number
}) {
  return post<CropRecommendationData>('/api/v1/crop/recommendation', {
    state: params.state,
    district: params.district,
    season: params.season,
    soil_input_mode: params.soil_input_mode,
    N: params.N ?? undefined,
    P: params.P ?? undefined,
    K: params.K ?? undefined,
    pH: params.pH ?? undefined,
    top_k: params.top_k ?? 5,
  })
}

/** Step 5: Primary recommendation view comparing field crops ranked by verified net profit */
export function fetchCropsCompare(params: {
  state: string; district: string; season: string; area_acres: number
  soil_input_mode?: string
  N?: number | null; P?: number | null; K?: number | null; pH?: number | null
}) {
  return post<CropsCompareData>('/api/v1/crops/compare', {
    state: params.state,
    district: params.district,
    season: params.season,
    area_acres: params.area_acres,
    soil_input_mode: params.soil_input_mode,
    N: params.N ?? undefined,
    P: params.P ?? undefined,
    K: params.K ?? undefined,
    pH: params.pH ?? undefined,
  })
}

/** Fetch live ThingSpeak soil sensor reading */
export function fetchSensorLatest(forceRefresh = false) {
  const qs = forceRefresh ? '?force_refresh=true' : ''
  return get<SensorLatestData>(`/api/v1/soil/sensor/latest${qs}`)
}

/** Fetch live Plant Vigor RGB optical sensor reading */
export function fetchPlantVigorLatest() {
  return get<PlantVigorData>('/api/v1/plant-vigor/latest')
}

export function fetchPlantVigorStatus() {
  return get<Record<string, unknown>>('/api/v1/plant-vigor/status')
}

/** Step 2: full report for a chosen crop */
export function fetchFullReport(params: {
  state: string; district: string; crop: string; season: string; area_acres: number
  soil_input_mode?: string
  N?: number | null; P?: number | null; K?: number | null; pH?: number | null
}) {
  return post<FullReportData>('/api/v1/report/full', {
    state: params.state,
    district: params.district,
    crop: params.crop,
    season: params.season,
    area_acres: params.area_acres,
    soil_input_mode: params.soil_input_mode,
    N: params.N ?? undefined,
    P: params.P ?? undefined,
    K: params.K ?? undefined,
    pH: params.pH ?? undefined,
  })
}

/** Step 3 (what-if): scenario simulation via real backend with optional price/cost overrides */
export function fetchScenario(params: {
  state: string; district: string; crop: string; season: string
  base_area_acres: number; alternate_areas: number[]
  price_override_rs_per_quintal?: number | null
  cost_override_rs_per_acre?: number | null
}) {
  return post<ScenarioData>('/api/v1/scenario/simulate', {
    state: params.state,
    district: params.district,
    crop: params.crop,
    season: params.season,
    base_area_acres: params.base_area_acres,
    alternate_areas: params.alternate_areas,
    price_override_rs_per_quintal: params.price_override_rs_per_quintal ?? undefined,
    cost_override_rs_per_acre: params.cost_override_rs_per_acre ?? undefined,
  })
}

/** Root Analysis: optical RGB GY-33 TCS34725 sensor evaluation */
export function fetchRootAnalysis(params: {
  red: number
  green: number
  blue: number
  clear: number
  baseline_clear?: number
}) {
  return post<RootAnalysisData>('/api/v1/root-analysis', params)
}

/** Root Analysis Live: fetch TCS34725 + NPK + NPK-adjusted Soil pH from ThingSpeak */
export function fetchRootAnalysisLive(forceRefresh = true) {
  return get<LiveRootAnalysisData>(`/api/v1/root-analysis/live?force_refresh=${forceRefresh}`)
}
