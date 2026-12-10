import { useState, useEffect } from 'react'
import { fetchScenario } from '../api'
import type { FullReportData, ScenarioData } from '../types'
import { ShieldAlertIcon, TrendingUpIcon, AlertTriangleIcon, SparklesIcon } from './Icons'
import { useLang } from '../i18n/LanguageContext'
import Badge from './Badge'

interface Props {
  report: FullReportData
  onScenarioUpdated?: (data: ScenarioData) => void
}

export default function WhatIfScenarios({ report, onScenarioUpdated }: Props) {
  const { t, lang } = useLang()
  const cropName = report.request_summary.crop || 'Crop'
  const districtName = report.request_summary.district || 'District'
  const baseArea = report.request_summary.area_acres || 2.0
  const basePrice = report.profitability.market_price_rs_per_quintal ?? 4700
  const baseCost = report.profitability.cost_c2_rs_per_acre ?? 22500

  // 1. Area Selector State
  const [selectedArea, setSelectedArea] = useState<number>(baseArea)
  const areaOptions = [1.0, 2.0, 3.0, 5.0, 10.0]

  // 2. Price Crash Preset State
  const [priceCrashPreset, setPriceCrashPreset] = useState<'none' | '-25%' | '-40%'>('none')
  const [customPriceOverride, setCustomPriceOverride] = useState<number | null>(null)
  const [customCostOverride, setCustomCostOverride] = useState<number | null>(null)

  // 3. Water Availability Scenario State
  const [waterScenario, setWaterScenario] = useState<'normal' | 'deficit_25' | 'drought_40' | 'surplus_20'>('normal')

  const [scenarioData, setScenarioData] = useState<ScenarioData | null>(null)
  const [loading, setLoading] = useState<boolean>(false)

  const activePrice = priceCrashPreset === '-25%' ? Math.round(basePrice * 0.75) :
                      priceCrashPreset === '-40%' ? Math.round(basePrice * 0.60) :
                      customPriceOverride

  const loadScenario = async () => {
    setLoading(true)
    try {
      const alts = areaOptions.filter(a => a !== selectedArea)
      const data = await fetchScenario({
        state: report.request_summary.state,
        district: districtName,
        crop: report.request_summary.crop,
        season: report.request_summary.season,
        base_area_acres: selectedArea,
        alternate_areas: alts,
        price_override_rs_per_quintal: activePrice,
        cost_override_rs_per_acre: customCostOverride
      })
      setScenarioData(data)
      if (onScenarioUpdated) onScenarioUpdated(data)
    } catch {
      setScenarioData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadScenario()
  }, [selectedArea, priceCrashPreset, customPriceOverride, customCostOverride])

  // Crop-specific qualitative water & irrigation advisory text
  const getWaterAdvisory = () => {
    const c = cropName.toLowerCase()
    if (c.includes('soya')) {
      return {
        stageEn: 'Critical Growth Stage: Flowering & Pod Filling (R3-R5 stage)',
        stageMr: 'नाजूक वाढीचा टप्पा: फुलधारणा आणि शेंगा भरणे',
        tipEn: 'Deficit rainfall during pod filling reduces seed weight. Apply protective micro-irrigation or bio-mulch if dry spell exceeds 12 days.',
        tipMr: 'शेंगा भरण्याच्या काळात पाऊस कमी असल्यास ठिबक सिंचन किंवा आच्छादनाचा (मल्चिंग) वापर करा.'
      }
    } else if (c.includes('cotton')) {
      return {
        stageEn: 'Critical Growth Stage: Square Formation & Boll Development',
        stageMr: 'नाजूक वाढीचा टप्पा: पाते धारणा आणि बोंड विकास',
        tipEn: 'Moisture stress during boll formation leads to boll shedding. Foliar spray of 1% KNo3 (Potassium Nitrate) helps reduce drought impact.',
        tipMr: 'बोंडे धरण्याच्या काळात पाण्याचा ताण आल्यास बोंड गळ होते. १% पोटॅशियम नायट्रेटची फवारणी फायदेशीर ठरते.'
      }
    } else if (c.includes('wheat')) {
      return {
        stageEn: 'Critical Growth Stage: Crown Root Initiation (21 days post-sowing) & Flowering',
        stageMr: 'नाजूक वाढीचा टप्पा: मुकुटमुळे फुटणे (पेरणीनंतर २१ दिवस) आणि फुलधारणा',
        tipEn: 'CRI stage irrigation is essential for tiller count. If water is limited, prioritize CRI and flowering stage irrigations.',
        tipMr: 'मुकुटमुळे फुटण्याच्या वेळी पाणी देणे अत्यावश्यक आहे.'
      }
    } else {
      return {
        stageEn: 'Critical Growth Stage: Vegetative Peak & Grain/Fruit Formation',
        stageMr: 'नाजूक वाढीचा टप्पा: दाणे/फळ धारणा',
        tipEn: 'Ensure soil moisture retention using organic mulching and protective sprinkler irrigation during critical dry windows.',
        tipMr: 'कोरड्या काळात मातीतील ओलावा टिकवून ठेवण्यासाठी आच्छादन आणि तुषार सिंचनाचा वापर करा.'
      }
    }
  }

  const waterAdv = getWaterAdvisory()

  return (
    <div className="card" style={{ marginBottom: '1.5rem', borderLeft: '4px solid #d97706' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldAlertIcon size={22} color="#d97706" />
          <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>
            {t('Step 8: Interactive What-If Risk & Scenario Simulator', 'पायरी ८: परस्परसंवादी काय-जर जोखीम आणि परिस्थिती सिम्युलेटर')}
          </span>
        </div>
        <span style={{ fontSize: '0.75rem', background: '#fef3c7', color: '#b45309', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '9999px', border: '1px solid #fde68a' }}>
          MULTI-VARIABLE SIMULATOR
        </span>
      </div>

      {/* ── SECTION 1: LAND AREA WHAT-IF CHANGE ── */}
      <div style={{ marginBottom: '1.25rem', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '1rem', borderRadius: '0.75rem' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#166534', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <SparklesIcon size={16} color="#15803d" />
          <span>{t('Scenario 1: Land Area Scaling What-If (Acres)', 'परिस्थिती १: क्षेत्रफळ बदल व नफा मोजणी (एकरी)')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {areaOptions.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setSelectedArea(area)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '0.5rem',
                fontSize: '0.8125rem',
                fontWeight: 700,
                border: '1px solid',
                borderColor: selectedArea === area ? '#15803d' : '#cbd5e1',
                background: selectedArea === area ? '#15803d' : 'white',
                color: selectedArea === area ? 'white' : '#334155',
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              {area} {t('Acres', 'एकर')} {area === baseArea && `(${t('Base', 'मूळ')})`}
            </button>
          ))}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#166534', marginTop: '0.5rem', fontWeight: 500 }}>
          {t(`Simulating farm scale for ${selectedArea} acres of ${cropName}. Total yield and net profit scale proportionally.`, `${cropName} च्या ${selectedArea} एकर क्षेत्रासाठी एकूण उत्पादन आणि निव्वळ नफ्याची गणना.`)}
        </div>
      </div>

      {/* ── SECTION 2: MARKET PRICE CRASH PRESETS ── */}
      <div style={{ marginBottom: '1.25rem', background: '#fffbe6', border: '1px solid #ffe58f', padding: '1rem', borderRadius: '0.75rem' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#78350f', marginBottom: '0.5rem' }}>
          {t('Scenario 2: Market Price Crash & Stress Test', 'परिस्थिती २: बाजारभाव घसरण व ताण चाचणी')}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => { setPriceCrashPreset('none'); setCustomPriceOverride(null) }}
            style={{
              fontSize: '0.8125rem',
              padding: '0.4rem 0.875rem',
              borderColor: priceCrashPreset === 'none' && !customPriceOverride ? '#15803d' : '#cbd5e1',
              background: priceCrashPreset === 'none' && !customPriceOverride ? '#f0fdf4' : 'white',
              color: priceCrashPreset === 'none' && !customPriceOverride ? '#166534' : '#334155',
              fontWeight: 700
            }}
          >
            {t('Baseline Price (₹' + basePrice + '/q)', 'मूळ किंमत (₹' + basePrice + '/क्विं)')}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => { setPriceCrashPreset('-25%'); setCustomPriceOverride(null) }}
            style={{
              fontSize: '0.8125rem',
              padding: '0.4rem 0.875rem',
              borderColor: priceCrashPreset === '-25%' ? '#d97706' : '#cbd5e1',
              background: priceCrashPreset === '-25%' ? '#fffbe6' : 'white',
              color: priceCrashPreset === '-25%' ? '#92400e' : '#334155',
              fontWeight: 700
            }}
          >
            {t('-25% Price Crash (₹' + Math.round(basePrice * 0.75) + '/q)', '-२५% बाजारभाव घसरण')}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => { setPriceCrashPreset('-40%'); setCustomPriceOverride(null) }}
            style={{
              fontSize: '0.8125rem',
              padding: '0.4rem 0.875rem',
              borderColor: priceCrashPreset === '-40%' ? '#dc2626' : '#cbd5e1',
              background: priceCrashPreset === '-40%' ? '#fef2f2' : 'white',
              color: priceCrashPreset === '-40%' ? '#991b1b' : '#334155',
              fontWeight: 700
            }}
          >
            {t('-40% Severe Crash (₹' + Math.round(basePrice * 0.60) + '/q)', '-४०% गंभीर घसरण')}
          </button>
        </div>

        {priceCrashPreset !== 'none' && (
          <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 600 }}>
            {t(`Active Stress Test: ${priceCrashPreset} Market Price Drop (Recalculating Net Profit & Risk)`, `सक्रिय ताण चाचणी: ${priceCrashPreset} बाजारभाव घसरण`)}
          </div>
        )}
      </div>

      {/* ── SECTION 3: WATER AVAILABILITY & RAINFALL SHOCK (QUALITATIVE ADVISORY) ── */}
      <div style={{ marginBottom: '1.25rem', background: '#f0f9ff', border: '1.5px solid #bae6fd', padding: '1rem', borderRadius: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <TrendingUpIcon size={18} color="#0284c7" />
            <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0369a1' }}>
              {t('Scenario 3: Water Availability & Rainfall Shock Scenario', 'परिस्थिती ३: पाणी उपलब्धता व पाऊस जोखीम परिस्थिती')}
            </span>
          </div>
          <span style={{ fontSize: '0.6875rem', background: '#e0f2fe', color: '#0369a1', fontWeight: 700, padding: '0.2rem 0.6rem', borderRadius: '9999px', border: '1px solid #7dd3fc' }}>
            QUALITATIVE AGRONOMIC CONTEXT
          </span>
        </div>

        {/* Water scenario selector */}
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <button
            type="button"
            onClick={() => setWaterScenario('normal')}
            style={{
              fontSize: '0.78rem', padding: '0.35rem 0.75rem', borderRadius: '0.4rem', fontWeight: 600,
              border: '1px solid', borderColor: waterScenario === 'normal' ? '#0284c7' : '#cbd5e1',
              background: waterScenario === 'normal' ? '#e0f2fe' : 'white', color: waterScenario === 'normal' ? '#0369a1' : '#475569'
            }}
          >
            {t('Normal Rainfall (100%)', 'सामान्य पाऊस (१००%)')}
          </button>
          <button
            type="button"
            onClick={() => setWaterScenario('deficit_25')}
            style={{
              fontSize: '0.78rem', padding: '0.35rem 0.75rem', borderRadius: '0.4rem', fontWeight: 600,
              border: '1px solid', borderColor: waterScenario === 'deficit_25' ? '#d97706' : '#cbd5e1',
              background: waterScenario === 'deficit_25' ? '#fffbe6' : 'white', color: waterScenario === 'deficit_25' ? '#92400e' : '#475569'
            }}
          >
            {t('Deficit Monsoon (-25%)', 'कमी पाऊस (-२५%)')}
          </button>
          <button
            type="button"
            onClick={() => setWaterScenario('drought_40')}
            style={{
              fontSize: '0.78rem', padding: '0.35rem 0.75rem', borderRadius: '0.4rem', fontWeight: 600,
              border: '1px solid', borderColor: waterScenario === 'drought_40' ? '#dc2626' : '#cbd5e1',
              background: waterScenario === 'drought_40' ? '#fef2f2' : 'white', color: waterScenario === 'drought_40' ? '#991b1b' : '#475569'
            }}
          >
            {t('Severe Dry Spell (-40%)', 'गंभीर दुष्काळ (-४०%)')}
          </button>
          <button
            type="button"
            onClick={() => setWaterScenario('surplus_20')}
            style={{
              fontSize: '0.78rem', padding: '0.35rem 0.75rem', borderRadius: '0.4rem', fontWeight: 600,
              border: '1px solid', borderColor: waterScenario === 'surplus_20' ? '#16a34a' : '#cbd5e1',
              background: waterScenario === 'surplus_20' ? '#f0fdf4' : 'white', color: waterScenario === 'surplus_20' ? '#15803d' : '#475569'
            }}
          >
            {t('Surplus Rain (+20%)', 'जादा पाऊस (+२०%)')}
          </button>
        </div>

        {/* Clean, well-styled Agronomic Guidance Box */}
        <div style={{ background: 'white', border: '1px solid #7dd3fc', borderRadius: '0.5rem', padding: '0.85rem', marginBottom: '0.5rem' }}>
          <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#0369a1', marginBottom: '0.35rem' }}>
            {lang === 'mr' ? waterAdv.stageMr : waterAdv.stageEn}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#0c4a6e', lineHeight: 1.5, marginBottom: '0.5rem' }}>
            {lang === 'mr' ? waterAdv.tipMr : waterAdv.tipEn}
          </div>

          <div style={{
            background: '#f8fafc', borderLeft: '3px solid #0284c7', padding: '0.6rem 0.75rem',
            fontSize: '0.75rem', color: '#334155', borderRadius: '0.25rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start'
          }}>
            <AlertTriangleIcon size={16} color="#0284c7" />
            <div>
              <div style={{ fontWeight: 800, color: '#0369a1', marginBottom: '0.2rem' }}>
                {t('QUALITATIVE CONTEXT ONLY: Canonical XGBoost model does not contain a validated quantitative irrigation/water feature. No fabricated yield multiplier is applied.', 
                   'गुणात्मक संदर्भ माहिती: कॅनोनिकल XGBoost मॉडेलमध्ये कोणताही बनावट सिंचन/पाणी गुणक वापरलेला नाही.')}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#475569', lineHeight: 1.45 }}>
                {t(
                  'AgriAssist-XAI relies on validated historical district climate baselines. For water availability scenarios, qualitative agronomic guidance (ICAR/KVK critical growth stage advisories) is provided rather than applying arbitrary uncalibrated yield multipliers.',
                  'AgriAssist-XAI प्रमाणित ऐतिहासिक जिल्हा हवामान बेसलाइनवर आधारित आहे. पाऊस/पाणी बदलाच्या परिस्थितीसाठी ICAR/KVK तत्त्वांनुसार मार्गदर्शक सल्ला दिला जातो.'
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 4: ADVANCED CUSTOM PRICE & COST OVERRIDES ── */}
      <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.75rem' }}>
          {t('Scenario 4: Custom Price & Cost Overrides', 'परिस्थिती ४: सानुकूल भाव व खर्च सवलत')}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label className="form-label">{t('Custom Price Override (₹/quintal)', 'सानुकूल भाव (₹/क्विंटल)')}</label>
            <input
              type="number"
              className="form-input"
              placeholder={`Default: ₹${basePrice}`}
              value={customPriceOverride ?? ''}
              onChange={(e) => {
                const val = e.target.value ? parseFloat(e.target.value) : null
                setCustomPriceOverride(val)
                setPriceCrashPreset('none')
              }}
            />
          </div>

          <div>
            <label className="form-label">{t('Custom Cultivation Cost (₹/acre)', 'सानुकूल खर्च (₹/एकरी)')}</label>
            <input
              type="number"
              className="form-input"
              placeholder={`Default: ₹${baseCost}`}
              value={customCostOverride ?? ''}
              onChange={(e) => {
                const val = e.target.value ? parseFloat(e.target.value) : null
                setCustomCostOverride(val)
              }}
            />
          </div>
        </div>
      </div>

      {/* ── SIMULATION RESULTS TABLE ── */}
      {loading ? (
        <div className="skeleton" style={{ height: '90px', width: '100%' }} />
      ) : scenarioData ? (
        <div>
          <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{t(`Simulated Financial Performance (${selectedArea} Acres Baseline)`, `नफा व जोखीम नमुने (${selectedArea} एकर आधार)`)}</span>
            {activePrice && (
              <span style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 700 }}>
                {t(`Active Price: ₹${activePrice}/q`, `सक्रिय भाव: ₹${activePrice}/क्विं`)}
              </span>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                  <th style={{ padding: '0.5rem', borderBottom: '1px solid #cbd5e1' }}>{t('Area (Acres)', 'क्षेत्रफळ (एकरी)')}</th>
                  <th style={{ padding: '0.5rem', borderBottom: '1px solid #cbd5e1' }}>{t('Yield (q)', 'उत्पादन (क्विंटल)')}</th>
                  <th style={{ padding: '0.5rem', borderBottom: '1px solid #cbd5e1' }}>{t('Revenue (₹)', 'उत्पन्न (₹)')}</th>
                  <th style={{ padding: '0.5rem', borderBottom: '1px solid #cbd5e1' }}>{t('Cost (₹)', 'खर्च (₹)')}</th>
                  <th style={{ padding: '0.5rem', borderBottom: '1px solid #cbd5e1' }}>{t('Net Profit (₹)', 'निव्वळ नफा (₹)')}</th>
                  <th style={{ padding: '0.5rem', borderBottom: '1px solid #cbd5e1' }}>{t('Risk Rating', 'जोखीम दर्जा')}</th>
                </tr>
              </thead>
              <tbody>
                {scenarioData.alternate_scenarios.map((sc, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #e2e8f0', background: sc.area_acres === selectedArea ? '#f0fdf4' : 'white' }}>
                    <td style={{ padding: '0.5rem', fontWeight: 700 }}>
                      {sc.area_acres} ac {sc.area_acres === selectedArea && `(${t('Selected', 'निवडलेले')})`}
                    </td>
                    <td style={{ padding: '0.5rem' }}>{sc.total_yield_quintal} q</td>
                    <td style={{ padding: '0.5rem' }}>₹{sc.total_revenue_rs?.toLocaleString('en-IN')}</td>
                    <td style={{ padding: '0.5rem' }}>₹{sc.total_cost_rs?.toLocaleString('en-IN')}</td>
                    <td style={{
                      padding: '0.5rem',
                      fontWeight: 800,
                      color: (sc.total_profit_rs ?? 0) < 0 ? '#dc2626' : '#15803d'
                    }}>
                      {(sc.total_profit_rs ?? 0) < 0 ? `LOSS (₹${Math.abs(sc.total_profit_rs).toLocaleString('en-IN')})` : `₹${sc.total_profit_rs?.toLocaleString('en-IN')}`}
                    </td>
                    <td style={{ padding: '0.5rem' }}>
                      <Badge value={sc.risk_level} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  )
}
