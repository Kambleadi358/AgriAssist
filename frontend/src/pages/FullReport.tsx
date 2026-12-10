import { useState, useEffect } from 'react'
import type { CropRecommendation, FullReportData, InputParams, ShapContribution } from '../types'
import { fetchFullReport } from '../api'
import WarningBanner from '../components/WarningBanner'
import Badge from '../components/Badge'
import WhatIfScenarios from '../components/WhatIfScenarios'
import { PrinterIcon } from '../components/Icons'
import { useLang } from '../i18n/LanguageContext'
import logoUrl from '../assets/logo.png'

interface Props {
  crop: CropRecommendation
  params: InputParams
  onBack: () => void
  onGoHome?: () => void
}

function Rs(amount: number | null | undefined): string {
  if (amount == null) return 'N/A'
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function RsWithLoss(amount: number | null | undefined): { text: string; isLoss: boolean } {
  if (amount == null) return { text: 'N/A', isLoss: false }
  const isLoss = amount < 0
  return {
    text: isLoss
      ? `LOSS ₹${Math.abs(amount).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
      : `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
    isLoss,
  }
}

/** Normalise risk_level strings from backend → canonical 4-tier */
function parseRisk(raw: string): 'critical' | 'high' | 'moderate' | 'low' | 'unknown' {
  const s = (raw ?? '').toLowerCase()
  if (s.includes('critical')) return 'critical'
  if (s.includes('high') || s.includes('loss')) return 'high'
  if (s.includes('moderate') || s.includes('medium')) return 'moderate'
  if (s.includes('low')) return 'low'
  return 'unknown'
}

const RISK_META: Record<string, {
  label: string; labelMr: string; color: string; bg: string;
  border: string; bar: string; advice: string; adviceMr: string; icon: string
}> = {
  critical: {
    label: 'CRITICAL RISK', labelMr: 'अत्यंत उच्च जोखीम',
    color: '#7f1d1d', bg: '#fff1f2', border: '#fca5a5', bar: '#dc2626',
    advice: 'Severe loss likely. Do NOT proceed without reviewing alternatives. Consider district credit facilities.',
    adviceMr: 'मोठ्या तोट्याची शक्यता. पर्यायांचा विचार केल्याशिवाय पुढे जाऊ नका.',
    icon: '⛔',
  },
  high: {
    label: 'HIGH RISK', labelMr: 'उच्च जोखीम',
    color: '#991b1b', bg: '#fef2f2', border: '#fca5a5', bar: '#ef4444',
    advice: 'Market price or input cost volatility makes this a high-risk choice. Compare other crops before deciding.',
    adviceMr: 'बाजारभावातील चढ-उतारामुळे हे निवडणे धोकादायक आहे. इतर पिकांशी तुलना करा.',
    icon: '🔴',
  },
  moderate: {
    label: 'MODERATE RISK', labelMr: 'मध्यम जोखीम',
    color: '#78350f', bg: '#fffbeb', border: '#fbbf24', bar: '#f59e0b',
    advice: 'Acceptable risk with good management. Watch market prices near harvest.',
    adviceMr: 'योग्य व्यवस्थापनाने ही जोखीम स्वीकार्य आहे. काढणीजवळ बाजारभावावर लक्ष ठेवा.',
    icon: '🟡',
  },
  low: {
    label: 'LOW RISK', labelMr: 'कमी जोखीम',
    color: '#14532d', bg: '#f0fdf4', border: '#86efac', bar: '#22c55e',
    advice: 'Strong probability of profit. Ensure timely sowing and recommended fertilizer schedule.',
    adviceMr: 'नफ्याची चांगली शक्यता. वेळेवर पेरणी आणि शिफारस केलेले खत वापरा.',
    icon: '🟢',
  },
  unknown: {
    label: 'RISK UNKNOWN', labelMr: 'जोखीम अज्ञात',
    color: '#334155', bg: '#f8fafc', border: '#cbd5e1', bar: '#94a3b8',
    advice: 'Insufficient data for risk classification.',
    adviceMr: 'जोखीम वर्गीकरणासाठी पुरेसा डेटा नाही.',
    icon: '⚪',
  },
}

function RiskMeter({ level }: { level: ReturnType<typeof parseRisk> }) {
  const meta = RISK_META[level]
  const tiers = ['low', 'moderate', 'high', 'critical']
  const activeIdx = tiers.indexOf(level)

  return (
    <div className="risk-meter-wrap" style={{ borderColor: meta.border }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.75rem' }}>
        <span style={{ fontSize: '1.5rem' }}>{meta.icon}</span>
        <div>
          <div style={{ fontWeight: 900, fontSize: '1.05rem', color: meta.color, letterSpacing: '0.03em' }}>
            {meta.label}
          </div>
          <div style={{ fontSize: '0.78rem', color: meta.color, opacity: 0.8 }}>{meta.labelMr}</div>
        </div>
      </div>

      {/* 4-tier visual bar */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '0.625rem' }}>
        {tiers.map((tier, idx) => {
          const m = RISK_META[tier]
          const isActive = idx <= activeIdx && activeIdx !== -1
          return (
            <div
              key={tier}
              style={{
                flex: 1, height: '10px', borderRadius: '999px',
                background: isActive ? m.bar : '#e2e8f0',
                transition: 'background 0.3s',
              }}
            />
          )
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6rem', color: '#94a3b8', marginBottom: '0.75rem', fontWeight: 600 }}>
        <span>LOW</span><span>MODERATE</span><span>HIGH</span><span>CRITICAL</span>
      </div>

      {/* Advice */}
      <div style={{ fontSize: '0.8rem', color: meta.color, lineHeight: 1.6, background: meta.bg, borderRadius: '0.5rem', padding: '0.5rem 0.75rem' }}>
        {meta.advice}
      </div>
    </div>
  )
}

/** Visual SHAP horizontal bar */
function ShapBar({ shap, lang }: { shap: ShapContribution; lang: string }) {
  const abs = Math.abs(shap.shap_value_log_space)
  const pct = Math.min(abs * 300, 100) // scale for display
  const isPos = shap.shap_value_log_space >= 0
  return (
    <div style={{ marginBottom: '0.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', marginBottom: '3px' }}>
        <span style={{ color: '#334155', fontWeight: 500 }}>{shap.feature_group}</span>
        <span style={{ fontWeight: 700, color: isPos ? '#15803d' : '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
          {isPos ? '+' : ''}{shap.shap_value_log_space.toFixed(3)}&nbsp;
          <span style={{ fontWeight: 400, fontSize: '0.67rem', color: isPos ? '#16a34a' : '#b91c1c' }}>
            ({lang === 'mr' ? shap.impact_marathi : shap.impact})
          </span>
        </span>
      </div>
      <div style={{ height: '7px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: '999px',
          width: `${pct}%`,
          background: isPos
            ? 'linear-gradient(90deg, #16a34a, #4ade80)'
            : 'linear-gradient(90deg, #ef4444, #f87171)',
          transition: 'width 0.6s ease',
        }} />
      </div>
    </div>
  )
}

export default function FullReport({ crop, params, onBack, onGoHome }: Props) {
  const { t, lang } = useLang()

  const [report, setReport] = useState<FullReportData | null>(null)
  const [loadingReport, setLoadingReport] = useState(true)
  const [selectedArea, setSelectedArea] = useState<number>(params.area_acres)

  useEffect(() => {
    loadReport()
  }, [crop.crop_canonical_name, params.district, params.season])

  async function loadReport() {
    setLoadingReport(true)
    try {
      const data = await fetchFullReport({
        state: params.state,
        district: params.district,
        crop: crop.crop_canonical_name,
        season: params.season,
        area_acres: params.area_acres,
        soil_input_mode: params.soil_input_mode,
        N: params.N,
        P: params.P,
        K: params.K,
        pH: params.pH,
      })
      setReport(data)
      setSelectedArea(params.area_acres)
    } catch (err: unknown) {
      console.error('Failed to load report:', err)
    } finally {
      setLoadingReport(false)
    }
  }

  if (loadingReport || !report) {
    return (
      <div>
        <button className="btn-icon" onClick={onBack} style={{ marginBottom: '1rem' }}>← {t('Back', 'मागे')}</button>
        <div className="card" style={{ marginBottom: '0.875rem', textAlign: 'center', padding: '2.5rem' }}>
          <span className="spinner" style={{ display: 'inline-block', marginBottom: '0.75rem', borderTopColor: '#16a34a', border: '3px solid #e2e8f0', borderTopWidth: '3px' }} />
          <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0, fontWeight: 600 }}>
            {t('Calculating your personalised advisory report…', 'तुमचा वैयक्तिक सल्लागार अहवाल तयार होत आहे…')}
          </p>
        </div>
      </div>
    )
  }

  const { soil_analysis: soil, yield_prediction: yld, agronomic_nutrient_plan: agro,
    financial_fertilizer_cost: fert_cost, profitability: profit } = report

  const soilFallback = soil.soil_source !== 'farmer_provided' && soil.soil_source !== 'farmer_manual' && soil.soil_source !== 'sensor_calibrated'
  const fertFallback = agro.dosage_basis !== 'soil_test_adjusted'
  const isProfitAvailable = profit.profitability_available
  const riskLevel = parseRisk(isProfitAvailable ? profit.risk_level : 'unknown')
  const riskMeta = RISK_META[riskLevel]

  const currentProfitTotal = profit.total_profit_rs != null ? profit.total_profit_rs * (selectedArea / params.area_acres) : null
  const currentProfitAcre = currentProfitTotal != null ? currentProfitTotal / selectedArea : null
  const isLoss = currentProfitTotal != null && currentProfitTotal < 0
  const profitDisplay = RsWithLoss(currentProfitTotal)
  const profitAcreDisplay = RsWithLoss(currentProfitAcre)

  const cropTitle = crop.crop_canonical_name.charAt(0).toUpperCase() + crop.crop_canonical_name.slice(1)

  return (
    <div id="full-report-root">

      {/* ══ PDF Print Header ══ */}
      <div className="print-only pdf-header">
        <img src={logoUrl} alt="AgriAssist-XAI" style={{ height: '48px', objectFit: 'contain' }} />
        <div className="pdf-header-text">
          <div style={{ fontWeight: 800, fontSize: '18pt', color: '#14532d' }}>AgriAssist-XAI</div>
          <div style={{ fontSize: '9pt', color: '#64748b' }}>Explainable AI Decision Support System for Farmers | Capstone EDI-5</div>
        </div>
        <div className="pdf-header-meta">
          <div style={{ fontWeight: 700 }}>{cropTitle} — Decision Report</div>
          <div style={{ fontSize: '9pt', color: '#475569' }}>{params.district} · {params.season} · {selectedArea} acres</div>
          <div style={{ fontSize: '8pt', color: '#94a3b8' }}>Generated: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
        </div>
      </div>

      {/* ══ Screen Header ══ */}
      <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn-icon" onClick={onBack} aria-label={t('Back', 'मागे')}>←</button>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#14532d' }}>
              {cropTitle} — {t('Decision Report', 'निर्णय अहवाल')}
            </h2>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
              {params.district} · {params.season} · {selectedArea} {t('acres', 'एकर')}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {onGoHome && (
            <button
              className="btn-secondary"
              onClick={onGoHome}
              style={{ fontSize: '0.8125rem', padding: '0.4rem 0.85rem' }}
            >
              🏠 {t('Home Page', 'मुख्य पृष्ठ')}
            </button>
          )}
          <button
            className="btn-pdf"
            id="btn-save-pdf"
            onClick={() => window.print()}
            aria-label="Save as PDF"
          >
            <PrinterIcon size={15} />
            {t('Save as PDF', 'PDF सेव्ह करा')}
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════
          SECTION 0 — RISK ASSESSMENT (MAJOR)
      ══════════════════════════════════ */}
      <div className={`card risk-card-${riskLevel}`} style={{ marginBottom: '1rem', borderColor: riskMeta.border, background: riskMeta.bg }}>
        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: riskMeta.color, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.625rem' }}>
          {t('Risk Assessment', 'जोखीम मूल्यांकन')} · {t('Major Decision Factor', 'मुख्य निर्णय घटक')}
        </div>
        <RiskMeter level={riskLevel} />
        {isProfitAvailable && (
          <div style={{ marginTop: '0.75rem', fontSize: '0.72rem', color: '#64748b', fontStyle: 'italic' }}>
            {lang === 'mr' ? riskMeta.adviceMr : riskMeta.advice}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════
          SECTION 0.5 — COMPREHENSIVE INPUT AUDIT TRAIL
      ══════════════════════════════════ */}
      <div className="card" style={{ marginBottom: '1rem', borderLeft: '4px solid #16a34a', background: '#f8fafc' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#14532d', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>📋 {t('Complete Input Parameters & Provenance Audit Trail', 'संपूर्ण प्रविष्ट माहिती व माहिती उगम तक्ता')}</span>
          <span style={{ fontSize: '0.6875rem', background: '#dcfce7', color: '#15803d', padding: '0.2rem 0.5rem', borderRadius: '9999px', fontWeight: 700 }}>
            AUDITED
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', fontSize: '0.8125rem' }}>
          <div style={{ background: 'white', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>{t('Location & Season', 'स्थान व हंगाम')}</div>
            <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{params.district}, {params.state}</div>
            <div style={{ fontSize: '0.73rem', color: '#475569' }}>{params.season} Season · {selectedArea} Acres</div>
          </div>

          <div style={{ background: 'white', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>{t('Soil Parameters', 'माती घटक')}</div>
            <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
              N: {soil.inputs_analyzed?.N_kg_ha ?? 'N/A'} | P: {soil.inputs_analyzed?.P_kg_ha ?? 'N/A'} | K: {soil.inputs_analyzed?.K_kg_ha ?? 'N/A'} kg/ha
            </div>
            <div style={{ fontSize: '0.73rem', color: '#475569' }}>pH: {soil.inputs_analyzed?.pH ?? '6.8'} (SQI: {soil.soil_quality_index}/100)</div>
          </div>

          <div style={{ background: 'white', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>{t('Soil Data Source & Grade', 'माती माहिती स्रोत व ग्रेड')}</div>
            <div style={{ display: 'flex', gap: '0.35rem', marginTop: '3px', flexWrap: 'wrap' }}>
              <Badge value={soil.soil_source} prefix="source" />
              <Badge value={soil.confidence_grade} />
            </div>
            <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '3px' }}>{(soil as any).resolution_reason}</div>
          </div>

          <div style={{ background: 'white', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>{t('Economic & Climate Models', 'आर्थिक व हवामान मॉडेल्स')}</div>
            <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>Yield: Canonical XGBoost (R²=0.920)</div>
            <div style={{ fontSize: '0.73rem', color: '#475569' }}>
              Cost: CACP C2 Baseline | Price: {profit.price_source ?? 'HGB Model'}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════
          SECTION 1 — SOIL ANALYSIS
      ══════════════════════════════════ */}
      <div className={`card${soilFallback ? ' card-fallback' : ''}`} style={{ marginBottom: '0.875rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.625rem' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>
            <span className="section-icon" aria-hidden="true">🧪</span> {t('Soil Analysis', 'माती विश्लेषण')}
          </div>
          <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
            <Badge value={soil.soil_source} prefix={t('source', 'स्रोत')} />
            <Badge value={soil.confidence_grade} />
          </div>
        </div>

        {soil.confidence_warning && (
          <>
            <WarningBanner title={t('Soil Data Warning', 'माती डेटा चेतावणी')} body={soil.confidence_warning} />
            <div style={{ height: '0.5rem' }} />
          </>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem' }}>
          <div className="data-row">
            <span className="data-row-label">{t('Quality Index', 'गुणवत्ता निर्देशांक')}</span>
            <span className="data-row-value">{soil.soil_quality_index}/100</span>
          </div>
          <div className="data-row">
            <span className="data-row-label">{t('Class', 'वर्ग')}</span>
            <span className="data-row-value">{soil.quality_class}</span>
          </div>
          {soil.inputs_analyzed && (
            <>
              <div className="data-row"><span className="data-row-label">N (Nitrogen)</span><span className="data-row-value">{soil.inputs_analyzed.N_kg_ha} kg/ha</span></div>
              <div className="data-row"><span className="data-row-label">P (Phosphorus)</span><span className="data-row-value">{soil.inputs_analyzed.P_kg_ha} kg/ha</span></div>
              <div className="data-row"><span className="data-row-label">K (Potassium)</span><span className="data-row-value">{soil.inputs_analyzed.K_kg_ha} kg/ha</span></div>
              <div className="data-row"><span className="data-row-label">pH</span><span className="data-row-value">{soil.inputs_analyzed.pH}</span></div>
            </>
          )}
        </div>

        {(lang === 'en' ? soil.suggestions_english : soil.suggestions_marathi).map((s, i) => (
          <p key={i} style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.5rem', lineHeight: 1.5 }}>• {s}</p>
        ))}
      </div>

      {/* ══════════════════════════════════
          SECTION 2 — YIELD PREDICTION & SHAP XAI
      ══════════════════════════════════ */}
      <div className="card" style={{ marginBottom: '0.875rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.625rem' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>
            <span className="section-icon" aria-hidden="true">📈</span> {t('Yield Prediction & AI Explanation', 'उत्पन्न अंदाज व AI स्पष्टीकरण')}
          </div>
          <span className="badge badge-blue" style={{ fontSize: '0.65rem' }}>{yld.model} · R²={yld.model_log_r2}</span>
        </div>

        {yld.agronomic_season_warning && (
          <div style={{ marginBottom: '0.5rem' }}>
            <WarningBanner title={t('Agronomic Season Warning', 'हंगामी जोखीम चेतावणी')} body={yld.agronomic_season_warning} />
          </div>
        )}

        <div style={{ background: '#f8fafc', padding: '0.5rem 0.75rem', borderRadius: '0.375rem', border: '1px solid #e2e8f0', marginBottom: '0.75rem', fontSize: '0.73rem', color: '#475569' }}>
          <strong>{t('Climate Data:', 'हवामान डेटा:')}</strong> {lang === 'mr' ? yld.weather_input_note_marathi : yld.weather_input_note} ({yld.weather_input_source})
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem', marginBottom: '0.75rem' }}>
          <div className="data-row">
            <span className="data-row-label">{t('Per Acre', 'प्रति एकर')}</span>
            <span className="data-row-value" style={{ color: '#14532d', fontSize: '1.125rem' }}>
              {yld.yield_quintal_per_acre.toFixed(2)} q/ac
            </span>
          </div>
          <div className="data-row">
            <span className="data-row-label">{t('Total', 'एकूण')} ({selectedArea} ac)</span>
            <span className="data-row-value">{(yld.yield_quintal_per_acre * selectedArea).toFixed(2)} q</span>
          </div>
        </div>

        {/* SHAP Feature Attribution */}
        {yld.shap_feature_contributions_log && yld.shap_feature_contributions_log.length > 0 && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '0.875rem', borderRadius: '0.5rem', marginTop: '0.5rem' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#14532d', marginBottom: '0.75rem' }}>
              {t('Why This Yield? (AI Explanation — SHAP)', 'हे उत्पन्न का? (AI स्पष्टीकरण — SHAP)')}
            </div>
            <div style={{ marginBottom: '0.5rem' }}>
              {yld.shap_feature_contributions_log.map((shap: ShapContribution, idx: number) => (
                <ShapBar key={idx} shap={shap} lang={lang} />
              ))}
            </div>
            <div style={{ fontSize: '0.67rem', color: '#64748b', fontStyle: 'italic', paddingTop: '0.25rem', borderTop: '1px solid #bbf7d0' }}>
              {yld.shap_explanation_note}
            </div>
          </div>
        )}

        <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0.625rem 0 0', lineHeight: 1.6 }}>
          {lang === 'en' ? yld.explanation_english : yld.explanation_marathi}
        </p>
      </div>

      {/* ══════════════════════════════════
          SECTION 3 — NUTRIENT PLAN & FERTILIZER COST
      ══════════════════════════════════ */}
      <div className={`card${fertFallback ? ' card-fallback' : ''}`} style={{ marginBottom: '0.875rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.625rem' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>
            <span className="section-icon" aria-hidden="true">🌱</span> {t('Nutrient Plan & Fertilizer Cost', 'पोषण योजना व खत खर्च')}
          </div>
          <Badge value={agro.dosage_basis} />
        </div>

        {agro.confidence_warning && (
          <div style={{ marginBottom: '0.5rem' }}>
            <WarningBanner title={t('Fertilizer Warning', 'खत चेतावणी')} body={agro.confidence_warning} />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.75rem' }}>
          {[
            { label: 'Urea', val: agro.recommended_dosage_per_acre.Urea_kg, hint: t('Nitrogen source', 'नायट्रोजन स्रोत') },
            { label: 'DAP',  val: agro.recommended_dosage_per_acre.DAP_kg,  hint: t('Phosphorus source', 'फॉस्फरस स्रोत') },
            { label: 'MOP',  val: agro.recommended_dosage_per_acre.MOP_kg,  hint: t('Potassium source', 'पोटॅशियम स्रोत') },
          ].map(({ label, val, hint }) => (
            <div key={label} style={{
              background: '#f0fdf4', borderRadius: '0.75rem',
              padding: '0.75rem', textAlign: 'center',
              border: '1px solid #bbf7d0'
            }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#14532d' }}>{val}</div>
              <div style={{ fontSize: '0.7rem', color: '#14532d', fontWeight: 700 }}>{label} kg/ac</div>
              <div style={{ fontSize: '0.62rem', color: '#64748b', marginTop: '2px' }}>{hint}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem', background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
          <div className="data-row">
            <span className="data-row-label">{t('Fertilizer Cost/Acre', 'खताचा खर्च/एकर')}</span>
            <span className="data-row-value">{Rs(fert_cost.fertilizer_cost_rs_per_acre)}</span>
          </div>
          <div className="data-row">
            <span className="data-row-label">{t('Total Fertilizer Cost', 'एकूण खताचा खर्च')}</span>
            <span className="data-row-value">{Rs(fert_cost.fertilizer_cost_rs_per_acre * selectedArea)}</span>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════
          SECTION 4 — PROFITABILITY SUMMARY & C2 COST BREAKDOWN
      ══════════════════════════════════ */}
      <div className="card" style={{ marginBottom: '0.875rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.625rem' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>
            <span className="section-icon" aria-hidden="true">📊</span> {t('Profitability & C2 Cost Analysis', 'नफा आणि C2 खर्च विश्लेषण')}
          </div>
          {isProfitAvailable && (
            <span className={`badge ${
              riskLevel === 'low' ? 'badge-green'
              : riskLevel === 'moderate' ? 'badge-amber'
              : 'badge-red'
            }`}>
              {riskMeta.label}
            </span>
          )}
        </div>

        {!isProfitAvailable ? (
          <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', color: '#991b1b', padding: '1rem', borderRadius: '0.625rem', fontWeight: 700, fontSize: '0.875rem' }}>
            Profit estimate not available — no verified price/cost data
            <p style={{ fontWeight: 400, fontSize: '0.75rem', margin: '0.375rem 0 0', color: '#7f1d1d' }}>
              {profit.profitability_unavailability_reason}
            </p>
          </div>
        ) : (
          <div>
            {isLoss && (
              <div className="loss-banner" style={{ marginBottom: '0.875rem' }}>
                <span style={{ fontSize: '1.25rem' }}>⚠️</span>
                <div>
                  <div style={{ fontWeight: 900, fontSize: '1rem' }}>
                    {t('LOSS EXPECTED', 'तोटा अपेक्षित')}
                  </div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.85, marginTop: '2px' }}>
                    {t('This crop is projected to lose money at current market prices and input costs.', 'सध्याच्या बाजारभावात आणि खर्चात हे पीक तोट्यात जाण्याची शक्यता आहे.')}
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.375rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              <span className="citation-badge" style={{ fontSize: '0.67rem' }}>
                Price Source: {profit.price_source}
              </span>
              <span className="citation-badge" style={{ fontSize: '0.67rem' }}>
                Cost Source: {profit.cost_source} ({profit.cost_reference_year})
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem' }}>
              <div className="data-row">
                <span className="data-row-label">{t('Revenue/Acre', 'महसूल/एकर')}</span>
                <span className="data-row-value">{Rs(profit.revenue_rs_per_acre)}</span>
              </div>
              <div className="data-row">
                <span className="data-row-label">{t('Total Cultivation Cost (C2)/Acre', 'एकूण लागवड खर्च (C2)/एकर')}</span>
                <span className="data-row-value">{Rs(profit.cost_c2_rs_per_acre)}</span>
              </div>
              <div className="data-row">
                <span className="data-row-label">{isLoss ? t('LOSS/Acre', 'तोटा/एकर') : t('Profit/Acre', 'नफा/एकर')}</span>
                <span className={`data-row-value ${isLoss ? 'loss-value' : 'profit-value'}`} style={{ fontSize: '1.0625rem', fontWeight: 800 }}>
                  {profitAcreDisplay.text}
                </span>
              </div>
              <div className="data-row">
                <span className="data-row-label">{`ROI (${selectedArea} ac)`}</span>
                <span className={`data-row-value ${isLoss ? 'loss-value' : 'profit-value'}`} style={{ fontSize: '1.0625rem', fontWeight: 800 }}>
                  {profit.roi_percent}%
                </span>
              </div>
              <div className="data-row">
                <span className="data-row-label">{t('Total Revenue', 'एकूण महसूल')}</span>
                <span className="data-row-value">{Rs((profit.revenue_rs_per_acre || 0) * selectedArea)}</span>
              </div>
              <div className="data-row">
                <span className="data-row-label">
                  {isLoss ? t('Total LOSS', 'एकूण तोटा') : t('Total Profit', 'एकूण नफा')}
                </span>
                <span className={`data-row-value ${isLoss ? 'loss-value' : 'profit-value'}`} style={{ fontSize: '1.0625rem', fontWeight: 800 }}>
                  {profitDisplay.text}
                </span>
              </div>
            </div>

            {/* C2 COST EXPLANATION CALLOUT */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderLeft: '4px solid #0284c7',
              padding: '0.75rem',
              borderRadius: '0.5rem',
              marginTop: '0.85rem',
              fontSize: '0.78rem',
              color: '#334155',
              lineHeight: 1.55
            }}>
              <div style={{ fontWeight: 700, color: '#0369a1', marginBottom: '0.25rem' }}>
                {t('What is Total Cultivation Cost (C2)?', 'एकूण लागवड खर्च (C2 खर्च) म्हणजे काय?')}
              </div>
              {t(
                'Cost C2 (Comprehensive Cost of Cultivation) is the official total cost metric standardized by the CACP (Commission for Agricultural Costs and Prices, Govt. of India). It includes all direct paid-out cash expenses (Cost A2: seeds, fertilizers, pesticides, fuel, irrigation, hired labor), imputed value of family labor (FL), interest on working capital, land lease/rental value, and asset depreciation.',
                'C2 खर्चामध्ये बियाणे, खते, कीटकनाशके, इंधन आणि मजुरी या प्रत्यक्ष खर्चासह कौटुंबिक मजुरीचे मूल्य, जमिनीचे भाडे आणि भांडवलावरील व्याज या सर्वांचा समावेश होतो.'
              )}
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════
          SECTION 5 — WHAT-IF SCENARIO SIMULATOR
      ══════════════════════════════════ */}
      {isProfitAvailable && (
        <WhatIfScenarios report={report} />
      )}

      {/* ══════════════════════════════════
          BOTTOM ACTION BUTTONS
      ══════════════════════════════════ */}
      <div className="no-print" style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '2rem', flexWrap: 'wrap' }}>
        {onGoHome && (
          <button
            className="btn-secondary"
            onClick={onGoHome}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.25rem', fontWeight: 700 }}
          >
            🏠 {t('Go to Home Page', 'मुख्य पृष्ठावर जा')}
          </button>
        )}

        <button
          className="btn-secondary"
          onClick={onBack}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.25rem', fontWeight: 700 }}
        >
          ← {t('New Analysis / Change Inputs', 'नवीन विश्लेषण / बदल')}
        </button>

        <button
          className="btn-primary"
          onClick={() => window.print()}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.25rem', fontWeight: 800 }}
        >
          <PrinterIcon size={16} />
          {t('Print / Save PDF', 'प्रिंट / PDF सेव्ह करा')}
        </button>
      </div>

      {/* ══ PDF footer (print only) ══ */}
      <div className="print-only pdf-footer">
        AgriAssist-XAI · Capstone EDI-5 · All predictions are AI-generated estimates with confidence grades and provenance citations. Consult a local Krishi Vigyan Kendra before major decisions.
      </div>
    </div>
  )
}

