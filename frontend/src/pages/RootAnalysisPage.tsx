import { useState, useEffect } from 'react'
import { useLang } from '../i18n/LanguageContext'
import { fetchRootAnalysis, fetchRootAnalysisLive } from '../api'
import type { RootAnalysisData, LiveRootAnalysisData } from '../types'
import {
  SparklesIcon,
  ShieldAlertIcon,
  AlertTriangleIcon,
  ChevronRightIcon,
  CheckCircleIcon
} from '../components/Icons'

interface Props {
  onGoHome: () => void
  onStartDSS: () => void
}

export default function RootAnalysisPage({ onGoHome, onStartDSS }: Props) {
  const { t, lang } = useLang()

  // GY-33 Sensor Telemetry State
  const [red, setRed] = useState<number>(245)
  const [green, setGreen] = useState<number>(245)
  const [blue, setBlue] = useState<number>(240)
  const [clear, setClear] = useState<number>(4900)
  const [baselineClear] = useState<number>(5000)

  const [result, setResult] = useState<RootAnalysisData | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [liveLoading, setLiveLoading] = useState<boolean>(false)
  const [liveStatusMsg, setLiveStatusMsg] = useState<string | null>(null)
  const [soilNpkPh, setSoilNpkPh] = useState<LiveRootAnalysisData['soil_npk_ph'] | null>(null)

  const handleFetchLiveSensor = async () => {
    setLiveLoading(true)
    setLiveStatusMsg(null)
    try {
      const live = await fetchRootAnalysisLive(true)
      if (live.soil_npk_ph) {
        setSoilNpkPh(live.soil_npk_ph)
      }
      if (live.root_health && live.soil_npk_ph?.readings_raw) {
        const raw = live.soil_npk_ph.readings_raw
        setRed(Math.round(raw.tcs_red ?? live.root_health.rgb.R))
        setGreen(Math.round(raw.tcs_green ?? live.root_health.rgb.G))
        setBlue(Math.round(raw.tcs_blue ?? live.root_health.rgb.B))
        setClear(Math.round(raw.tcs_clear ?? live.root_health.rgb.clear))
        setResult(live.root_health)
        setLiveStatusMsg(
          `✅ Live ThingSpeak data loaded (${live.device_id || 'TS-3607853'}, age ${live.age_hours ?? 0}h).`
        )
      } else {
        setLiveStatusMsg(
          `ℹ️ ${live.message || 'ThingSpeak channel connected, waiting for first ESP32 telemetry upload.'}`
        )
      }
    } catch (err) {
      console.error(err)
      setLiveStatusMsg('❌ Failed to reach ThingSpeak live endpoint. Check backend server.')
    } finally {
      setLiveLoading(false)
    }
  }

  const handleLoadDemoValues = () => {
    // Realistic demo: slight browning stress + high-N NPK adjusting pH from 6.8 -> 6.53
    setRed(215)
    setGreen(168)
    setBlue(95)
    setClear(3400)
    setSoilNpkPh({
      readings_raw: { N: 115, P: 34, K: 46, pH: 6.53 },
      readings_converted_kg_ha: { N: 224.25, P: 66.3, K: 89.7, pH: 6.53 },
      ph_estimation: {
        base_ph: 6.8,
        adjusted_ph: 6.53,
        delta: -0.268,
        npk_mg_kg: { N: 115, P: 34, K: 46 },
        source: 'demo_npk_adjusted_estimate',
        reason_en: 'Demo NPK (115/34/46 mg/kg) adjusted soil pH from 6.8 to 6.53.'
      }
    })
    setLiveStatusMsg('✨ Demo TCS34725 + NPK & NPK-adjusted Soil pH values loaded.')
  }

  const runEvaluation = async (r: number, g: number, b: number, c: number, base: number) => {
    setLoading(true)
    try {
      const data = await fetchRootAnalysis({
        red: r,
        green: g,
        blue: b,
        clear: c,
        baseline_clear: base
      })
      setResult(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    handleFetchLiveSensor()
  }, [])

  useEffect(() => {
    runEvaluation(red, green, blue, clear, baselineClear)
  }, [red, green, blue, clear, baselineClear])

  const applyPreset = (preset: 'healthy' | 'warning' | 'critical') => {
    if (preset === 'healthy') {
      setRed(245)
      setGreen(245)
      setBlue(240)
      setClear(4900)
    } else if (preset === 'warning') {
      setRed(210)
      setGreen(160)
      setBlue(90)
      setClear(3200)
    } else if (preset === 'critical') {
      setRed(60)
      setGreen(45)
      setBlue(35)
      setClear(1200)
    }
  }

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      
      {/* ── HEADER BANNER ── */}
      <section style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        borderRadius: '1.25rem',
        padding: '2.5rem 2rem',
        color: 'white',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
        marginBottom: '2rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute', top: '-30%', right: '-10%', width: '350px', height: '350px',
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(34,197,94,0.15) 0%, rgba(0,0,0,0) 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            background: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.2)',
            padding: '0.35rem 0.85rem', borderRadius: '9999px', fontSize: '0.8125rem',
            fontWeight: 700, marginBottom: '1rem', color: '#4ade80'
          }}>
            <SparklesIcon size={16} color="#4ade80" />
            <span>{t('LIVE ESP32 + THINGSPEAK HARDWARE TELEMETRY', 'थेट ESP32 + THINGSPEAK हार्डवेअर टेलिमेट्री')}</span>
          </div>

          <h1 style={{ fontSize: '2.2rem', fontWeight: 900, marginBottom: '0.75rem', lineHeight: 1.2 }}>
            {t('GY-33 TCS34725 Root Health & NPK Soil pH Analysis', 'GY-33 TCS34725 मूळ आरोग्य आणि NPK माती pH विश्लेषण')}
          </h1>

          <p style={{ color: '#cbd5e1', fontSize: '0.95rem', maxWidth: '750px', lineHeight: 1.6, marginBottom: '0.25rem' }}>
            {t(
              'Real-time optical root discoloration diagnostics using GY-33 TCS34725 RGB photodiode telemetry combined with live ThingSpeak NPK values for automatic soil pH adjustment.',
              'GY-33 TCS34725 RGB सेन्सरद्वारे मुळांचे रंग विश्लेषण आणि थेट ThingSpeak NPK मूल्यांवरून मातीचा pH समायोजन.'
            )}
          </p>
        </div>
      </section>

      {/* ── PRESET CONTROLS & MANUAL SLIDERS GRID ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* LEFT CARD: SENSOR SIMULATION CONTROLS */}
        <div className="card" style={{ borderTop: '4px solid #16a34a' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem' }}>
            {t('GY-33 TCS34725 RGB Sensor Controls', 'GY-33 RGB सेन्सर नियंत्रक')}
          </h3>

          {/* LIVE SENSOR FETCH & DEMO VALUES BAR */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
            <button
              type="button"
              onClick={handleFetchLiveSensor}
              disabled={liveLoading}
              style={{
                padding: '0.5rem 0.95rem', borderRadius: '0.5rem', fontSize: '0.8125rem', fontWeight: 700,
                border: '1px solid #0284c7', background: '#0ea5e9', color: 'white', cursor: liveLoading ? 'wait' : 'pointer'
              }}
            >
              {liveLoading
                ? t('⏳ Fetching ThingSpeak...', '⏳ सेन्सर डेटा आणत आहे...')
                : t('📡 Fetch Live Sensor Data', '📡 थेट सेन्सर डेटा आणा')}
            </button>

            <button
              type="button"
              onClick={handleLoadDemoValues}
              style={{
                padding: '0.5rem 0.95rem', borderRadius: '0.5rem', fontSize: '0.8125rem', fontWeight: 700,
                border: '1px solid #a855f7', background: '#faf5ff', color: '#6b21a8', cursor: 'pointer'
              }}
            >
              ✨ {t('Load Demo Values', 'प्रात्यक्षिक मूल्ये भरा')}
            </button>
          </div>

          {liveStatusMsg && (
            <div style={{
              fontSize: '0.78rem', fontWeight: 600, padding: '0.45rem 0.75rem',
              borderRadius: '0.45rem', marginBottom: '0.85rem',
              background: '#f8fafc', border: '1px solid #cbd5e1', color: '#334155'
            }}>
              {liveStatusMsg}
            </div>
          )}

          {soilNpkPh?.ph_estimation && (
            <div style={{
              fontSize: '0.78rem', padding: '0.6rem 0.8rem', borderRadius: '0.5rem',
              marginBottom: '1rem', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46'
            }}>
              <div style={{ fontWeight: 800, marginBottom: '0.2rem' }}>
                🧪 {t('Real-Time NPK & Adjusted Soil pH', 'थेट NPK आणि समायोजित मातीचा pH')}
              </div>
              <div>
                N: <strong>{soilNpkPh.ph_estimation.npk_mg_kg.N}</strong> mg/kg | P: <strong>{soilNpkPh.ph_estimation.npk_mg_kg.P}</strong> mg/kg | K: <strong>{soilNpkPh.ph_estimation.npk_mg_kg.K}</strong> mg/kg
                {' → '}
                <strong>pH {soilNpkPh.ph_estimation.adjusted_ph}</strong>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#047857', marginTop: '0.15rem' }}>
                {soilNpkPh.ph_estimation.reason_en}
              </div>
            </div>
          )}

          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#475569', marginBottom: '0.5rem' }}>
              {t('Quick Test Presets — Root Health States', 'मूळ आरोग्य स्थिती प्रीसेट')}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => applyPreset('healthy')}
                style={{
                  padding: '0.45rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.8125rem', fontWeight: 700,
                  border: '1px solid #86efac', background: '#f0fdf4', color: '#166534', cursor: 'pointer'
                }}
              >
                🟢 {t('GOOD Vigor (Healthy Roots)', 'GOOD विगोर (निरोगी मुळे)')}
              </button>

              <button
                type="button"
                onClick={() => applyPreset('warning')}
                style={{
                  padding: '0.45rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.8125rem', fontWeight: 700,
                  border: '1px solid #fde68a', background: '#fffbeb', color: '#b45309', cursor: 'pointer'
                }}
              >
                🟡 {t('MODERATE Vigor (Early Stress)', 'MODERATE विगोर (सुरवातीचा ताण)')}
              </button>

              <button
                type="button"
                onClick={() => applyPreset('critical')}
                style={{
                  padding: '0.45rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.8125rem', fontWeight: 700,
                  border: '1px solid #fca5a5', background: '#fef2f2', color: '#991b1b', cursor: 'pointer'
                }}
              >
                🔴 {t('BAD Vigor (Severe Rot / Necrosis)', 'BAD विगोर (गंभीर कुजणे)')}
              </button>
            </div>
          </div>

          {/* RGB Sliders */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 700, color: '#dc2626' }}>
                <span>Red (R) Intensity</span>
                <span>{red} / 255</span>
              </div>
              <input
                type="range"
                min="0"
                max="255"
                value={red}
                onChange={(e) => setRed(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: '#dc2626' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 700, color: '#16a34a' }}>
                <span>Green (G) Intensity</span>
                <span>{green} / 255</span>
              </div>
              <input
                type="range"
                min="0"
                max="255"
                value={green}
                onChange={(e) => setGreen(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: '#16a34a' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 700, color: '#2563eb' }}>
                <span>Blue (B) Intensity</span>
                <span>{blue} / 255</span>
              </div>
              <input
                type="range"
                min="0"
                max="255"
                value={blue}
                onChange={(e) => setBlue(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: '#2563eb' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 700, color: '#0f172a' }}>
                <span>Clear Channel Brightness (Lux)</span>
                <span>{clear} / {baselineClear}</span>
              </div>
              <input
                type="range"
                min="100"
                max="8000"
                step="50"
                value={clear}
                onChange={(e) => setClear(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: '#0f172a' }}
              />
            </div>
          </div>
        </div>

        {/* RIGHT CARD: OPTICAL COLOR SWATCH & HARDWARE ARCHITECTURE */}
        <div className="card" style={{ borderTop: '4px solid #0284c7' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem' }}>
            {t('Reflected Optical Color & Hardware Setup', 'रंग परावर्तन व सेन्सर जोडणी संरचना')}
          </h3>

          {/* Color Swatch Box */}
          <div style={{
            background: result?.hex_code || '#FAFAFA',
            height: '80px',
            borderRadius: '0.75rem',
            border: '2px solid #cbd5e1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '1rem',
            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <span style={{
              background: 'rgba(0, 0, 0, 0.65)',
              color: 'white',
              padding: '0.35rem 0.85rem',
              borderRadius: '9999px',
              fontWeight: 800,
              fontSize: '0.875rem',
              fontFamily: 'monospace'
            }}>
              Reflected Color: {result?.hex_code}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
            <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>{t('Reflectance Brightness', 'प्रकाश परावर्तन तीव्रता')}</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a' }}>{result?.brightness_pct}%</div>
            </div>
            <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>{t('Health Status Code', 'आरोग्य कोड')}</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: result?.badge_color }}>{result?.status_code}</div>
            </div>
          </div>

          {/* Hardware setup reminder card from root.txt */}
          <div style={{ background: '#f0f9ff', padding: '0.85rem', borderRadius: '0.5rem', border: '1px solid #bae6fd', fontSize: '0.78rem', color: '#0c4a6e', lineHeight: 1.5 }}>
            <div style={{ fontWeight: 800, color: '#0369a1', marginBottom: '0.25rem' }}>
              🛠️ {t('Physical Alignment Guidelines (GY-33 Sensor):', 'सेन्सर जोडणी मार्गदर्शक तत्त्वे:')}
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              <li>{t('Sensor Distance: Position GY-33 exactly 5mm to 10mm from root bundle.', 'सेन्सर आणि मुळांमधील अंतर ५ ते १० मिमी असावे.')}</li>
              <li>{t('Ambient Shield: Cover apparatus with a dark enclosure shield to block ambient light.', 'सूर्यप्रकाश किंवा खोलीतील दिवा टाळण्यासाठी डार्क बॉक्स वापरा.')}</li>
              <li>{t('Medium: Hydroponic nutrient solution or clear water-soluble Agar Gel.', 'पाण्यात विरघळणारे जेल किंवा हायड्रोपोनिक माध्यम वापरा.')}</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── REAL-TIME CLASSIFICATION & DIAGNOSIS REPORT CARD ── */}
      {loading ? (
        <div className="skeleton" style={{ height: '200px', width: '100%' }} />
      ) : result ? (
        <div className="card" style={{ marginBottom: '2rem', borderLeft: `6px solid ${result.badge_color}` }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
              {result.status_code === 'NOMINAL_HEALTHY' && <CheckCircleIcon size={24} color="#15803d" />}
              {result.status_code === 'WARNING_STRESS' && <AlertTriangleIcon size={24} color="#d97706" />}
              {result.status_code === 'CRITICAL_ALERT' && <ShieldAlertIcon size={24} color="#dc2626" />}
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', margin: 0 }}>
                  {lang === 'mr' ? result.health_grade_mr : result.health_grade_en}
                </h2>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: 600 }}>
                  Color State: {lang === 'mr' ? result.color_state_mr : result.color_state_en}
                </div>
              </div>
            </div>

            <span style={{
              background: result.badge_color,
              color: 'white',
              fontWeight: 800,
              fontSize: '0.8125rem',
              padding: '0.35rem 0.85rem',
              borderRadius: '9999px'
            }}>
              {result.status_code}
            </span>
          </div>

          {/* STATUS ALERT BANNER */}
          <div style={{
            background: result.status_code === 'CRITICAL_ALERT' ? '#fef2f2' : result.status_code === 'WARNING_STRESS' ? '#fffbeb' : '#f0fdf4',
            border: `1.5px solid ${result.badge_color}`,
            padding: '1rem',
            borderRadius: '0.75rem',
            marginBottom: '1.25rem',
            fontWeight: 800,
            fontSize: '1.05rem',
            color: result.status_code === 'CRITICAL_ALERT' ? '#991b1b' : result.status_code === 'WARNING_STRESS' ? '#92400e' : '#14532d'
          }}>
            {lang === 'mr' ? result.status_text_mr : result.status_text_en}
          </div>

          {/* DIAGNOSIS & REMEDIATION GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
            
            {/* Diagnosis */}
            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
                🔍 {t('Scientific Diagnosis & Optical Finding', 'वैज्ञानिक निदान व प्रकाशकीय निष्कर्ष')}
              </div>
              <p style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.6, margin: 0 }}>
                {lang === 'mr' ? result.diagnosis_mr : result.diagnosis_en}
              </p>
            </div>

            {/* Actionable Treatment / Remediation */}
            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#15803d', marginBottom: '0.5rem' }}>
                🌱 {t('Agronomic Action Plan & Treatment', 'कृषी कृती योजना आणि उपाय')}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                {lang === 'mr' ? result.remediation_mr : result.remediation_en}
              </div>
            </div>

          </div>
        </div>
      ) : null}

      {/* ── FOOTER NAVIGATION BUTTONS ── */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={onGoHome}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, padding: '0.75rem 1.5rem' }}
        >
          🏠 {t('Go to Home Page', 'मुख्य पृष्ठावर जा')}
        </button>

        <button
          type="button"
          className="btn-primary"
          onClick={onStartDSS}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, padding: '0.75rem 1.75rem' }}
        >
          <span>{t('Launch Full Crop Advisory DSS', 'पिक सल्लागार DSS सुरू करा')}</span>
          <ChevronRightIcon size={18} color="white" />
        </button>
      </div>

    </div>
  )
}
