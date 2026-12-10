import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import type { CropRecommendationData, InputParams, SensorLatestData } from '../types'
import { fetchCropRecommendation, fetchSensorLatest } from '../api'
import { useLang } from '../i18n/LanguageContext'

const STATES = ['Maharashtra']
const DISTRICTS = [
  'Amravati','Akola','Aurangabad','Beed','Bhandara','Buldhana','Chandrapur',
  'Dhule','Gadchiroli','Gondia','Hingoli','Jalgaon','Jalna','Kolhapur',
  'Latur','Mumbai City','Mumbai Suburban','Nagpur','Nanded','Nandurbar',
  'Nashik','Osmanabad','Palghar','Parbhani','Pune','Raigad','Ratnagiri',
  'Sangli','Satara','Sindhudurg','Solapur','Thane','Wardha','Washim',
  'Yavatmal',
]
const SEASONS = ['Kharif','Rabi','Zaid','Whole Year']
const CUR_YEAR = new Date().getFullYear()

interface Props {
  onResults: (data: CropRecommendationData, params: InputParams) => void
}

export default function InputForm({ onResults }: Props) {
  const { t, lang } = useLang()

  const [state, setState] = useState('Maharashtra')
  const [district, setDistrict] = useState('')
  const [season, setSeason] = useState('')
  const [year] = useState(CUR_YEAR)
  const [area, setArea] = useState('2')

  // Soil input modes
  const [useSensor, setUseSensor] = useState(false)
  const [showSoil, setShowSoil] = useState(false)
  const [N, setN] = useState('')
  const [P, setP] = useState('')
  const [K, setK] = useState('')
  const [pH, setPH] = useState('')

  // ThingSpeak sensor state
  const [sensorData, setSensorData] = useState<SensorLatestData | null>(null)
  const [loadingSensor, setLoadingSensor] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const valid = district && season && parseFloat(area) > 0

  // Poll sensor data every 30 seconds when useSensor is enabled
  useEffect(() => {
    let interval: any = null
    if (useSensor) {
      loadSensor()
      interval = setInterval(loadSensor, 30000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [useSensor])

  async function loadSensor() {
    setLoadingSensor(true)
    try {
      const data = await fetchSensorLatest(true)
      setSensorData(data)
      const raw = data?.readings_raw
      if (raw) {
        if (raw.N !== undefined) setN(String(raw.N))
        if (raw.P !== undefined) setP(String(raw.P))
        if (raw.K !== undefined) setK(String(raw.K))
        if (raw.pH !== undefined) setPH(String(raw.pH))
      }
    } catch (err) {
      console.error('Failed to load sensor reading:', err)
    } finally {
      setLoadingSensor(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    setLoading(true)
    setError(null)
    const params: InputParams = {
      state, district, season, year,
      area_acres: parseFloat(area),
      soil_input_mode: useSensor ? 'sensor_latest' : (showSoil && N ? 'manual' : 'auto'),
      N: !useSensor && N ? parseFloat(N) : null,
      P: !useSensor && P ? parseFloat(P) : null,
      K: !useSensor && K ? parseFloat(K) : null,
      pH: !useSensor && pH ? parseFloat(pH) : null,
    }
    try {
      const data = await fetchCropRecommendation({
        state, district, season,
        soil_input_mode: params.soil_input_mode,
        N: params.N, P: params.P, K: params.K, pH: params.pH,
        top_k: 5,
      })
      onResults(data, params)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* ── Hero header ── */}
      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🌾</div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#14532d', margin: 0 }}>
          {t('AgriAssist Advisory', 'AgriAssist सल्लागार')}
        </h1>
        <p style={{ color: '#475569', fontSize: '0.9rem', marginTop: '0.375rem' }}>
          {t(
            'AI-powered crop, yield & profit advice for Maharashtra farmers',
            'महाराष्ट्रातील शेतकऱ्यांसाठी AI-आधारित पीक, उत्पन्न व नफा सल्ला'
          )}
        </p>
      </div>

      {/* ── Location card ── */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="section-title">{t('📍 Location & Season', '📍 स्थान व हंगाम')}</div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
          <div>
            <label className="form-label" htmlFor="state-sel">
              {t('State', 'राज्य')}
            </label>
            <select id="state-sel" className="form-input" value={state} onChange={e => setState(e.target.value)}>
              {STATES.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label className="form-label" htmlFor="district-sel">
              {t('District', 'जिल्हा')} <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <select id="district-sel" className="form-input" value={district} onChange={e => setDistrict(e.target.value)} required>
              <option value="">{t('Select district…', 'जिल्हा निवडा…')}</option>
              {DISTRICTS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>

          <div>
            <label className="form-label" htmlFor="season-sel">
              {t('Season', 'हंगाम')} <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <select id="season-sel" className="form-input" value={season} onChange={e => setSeason(e.target.value)} required>
              <option value="">{t('Select season…', 'हंगाम निवडा…')}</option>
              {SEASONS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label className="form-label" htmlFor="area-inp">
              {t('Land Area (acres)', 'जमीन (एकर)')} <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <input
              id="area-inp" type="number" min="0.5" step="0.5" className="form-input"
              value={area} onChange={e => setArea(e.target.value)}
              placeholder="e.g. 2.5"
            />
          </div>
        </div>
      </div>

      {/* ── Soil Input Mode Options ── */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>
            {t('🧪 Soil Health & Telemetry', '🧪 माती आरोग्य व सेन्सर')}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className={useSensor ? 'btn-primary' : 'btn-secondary'}
              style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
              onClick={() => {
                setUseSensor(s => !s)
                if (!useSensor) setShowSoil(false)
              }}
            >
              📡 {t('Use Live Sensor', 'थेट सेन्सर वापरा')}
            </button>
            <button
              type="button"
              className={showSoil ? 'btn-primary' : 'btn-secondary'}
              style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
              onClick={() => {
                setShowSoil(s => !s)
                if (!showSoil) setUseSensor(false)
              }}
            >
              📝 {t('Manual Input', 'माती कार्ड')}
            </button>
          </div>
        </div>

        {/* Live ThingSpeak Sensor Display */}
        {useSensor && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '0.5rem', padding: '0.875rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.85rem', color: '#166534' }}>
                📡 ThingSpeak IoT Station ({sensorData?.device_id || 'Connecting…'})
              </span>
              <span className={`badge ${sensorData?.badge_color || 'badge-blue'}`}>
                {sensorData?.provenance || 'connecting'}
              </span>
            </div>

            {sensorData?.banner_text && (
              <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', fontWeight: 800, fontSize: '0.75rem', padding: '0.375rem 0.625rem', borderRadius: '0.375rem', marginBottom: '0.5rem', textAlign: 'center' }}>
                ⚠️ {sensorData.banner_text}
              </div>
            )}

            {sensorData?.warning_english && (
              <p style={{ fontSize: '0.75rem', color: '#854d0e', margin: '0 0 0.5rem' }}>
                {lang === 'mr' ? sensorData.warning_marathi : sensorData.warning_english}
              </p>
            )}

            {loadingSensor ? (
              <div style={{ fontSize: '0.8rem', color: '#64748b' }}>⏳ Fetching latest telemetry from ThingSpeak feed…</div>
            ) : sensorData?.readings_converted_kg_ha ? (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ background: 'white', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>N</div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#15803d' }}>
                      {sensorData.readings_converted_kg_ha.N} <span style={{ fontSize: '0.65rem', fontWeight: 400 }}>kg/ha</span>
                    </div>
                    <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>({sensorData.readings_raw?.N} mg/kg)</div>
                  </div>
                  <div style={{ background: 'white', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>P</div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#15803d' }}>
                      {sensorData.readings_converted_kg_ha.P} <span style={{ fontSize: '0.65rem', fontWeight: 400 }}>kg/ha</span>
                    </div>
                    <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>({sensorData.readings_raw?.P} mg/kg)</div>
                  </div>
                  <div style={{ background: 'white', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>K</div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#15803d' }}>
                      {sensorData.readings_converted_kg_ha.K} <span style={{ fontSize: '0.65rem', fontWeight: 400 }}>kg/ha</span>
                    </div>
                    <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>({sensorData.readings_raw?.K} mg/kg)</div>
                  </div>
                  <div style={{ background: 'white', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>pH</div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#15803d' }}>
                      {sensorData.readings_converted_kg_ha.pH}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', textAlign: 'right' }}>
                  🕒 Reading Timestamp: {sensorData.created_at_utc} ({sensorData.age_hours}h ago)
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '0.8rem', color: '#b91c1c' }}>⚠️ {sensorData?.message || 'Sensor offline or unconfigured'}</div>
            )}
          </div>
        )}

        {/* Manual Soil Test Input */}
        {showSoil && !useSensor && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
            <div>
              <label className="form-label" htmlFor="N-inp">N (kg/ha)</label>
              <input id="N-inp" type="number" min="0" step="1" className="form-input"
                value={N} onChange={e => setN(e.target.value)} placeholder="e.g. 60" />
            </div>
            <div>
              <label className="form-label" htmlFor="P-inp">P (kg/ha)</label>
              <input id="P-inp" type="number" min="0" step="1" className="form-input"
                value={P} onChange={e => setP(e.target.value)} placeholder="e.g. 42" />
            </div>
            <div>
              <label className="form-label" htmlFor="K-inp">K (kg/ha)</label>
              <input id="K-inp" type="number" min="0" step="1" className="form-input"
                value={K} onChange={e => setK(e.target.value)} placeholder="e.g. 55" />
            </div>
            <div>
              <label className="form-label" htmlFor="pH-inp">pH</label>
              <input id="pH-inp" type="number" min="0" max="14" step="0.1" className="form-input"
                value={pH} onChange={e => setPH(e.target.value)} placeholder="e.g. 6.8" />
            </div>
          </div>
        )}

        {!showSoil && !useSensor && (
          <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0' }}>
            {t(
              'Without soil values, recommendations use district-level estimates. Live IoT sensors or manual cards improve accuracy.',
              'माती मूल्यांशिवाय जिल्हा-स्तरीय अंदाज वापरला जातो. सेन्सर किंवा माती कार्डसह अचूकता सुधारते.'
            )}
          </p>
        )}
      </div>

      {/* ── Soil-absent reminder ── */}
      {!showSoil && !useSensor && (
        <div className="warning-banner" style={{ marginBottom: '1rem' }} role="note">
          <span className="warning-banner-icon">ℹ️</span>
          <div>
            <div className="warning-banner-title">
              {t('No Soil Card or Sensor — District Baseline Aggregate Will Be Used', 'माती कार्ड किंवा सेन्सर नाही — जिल्हा सरासरी वापरली जाईल')}
            </div>
            <p className="warning-banner-body">
              {t(
                'Crop recommendations will show a confidence warning. Results are indicative only until measured N, P, K, pH are provided.',
                'पीक शिफारसींमध्ये आत्मविश्वास चेतावणी दिसेल. माती N, P, K, pH दिल्याशिवाय परिणाम केवळ सूचक असतात.'
              )}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="error-banner" style={{ marginBottom: '1rem' }} role="alert">
          <span style={{ fontSize: '1.2rem' }}>🚫</span>
          <div>
            <div className="error-banner-title">{t('API Error', 'API त्रुटी')}</div>
            <p className="error-banner-body">{error}</p>
          </div>
        </div>
      )}

      <button type="submit" className="btn-primary" disabled={!valid || loading} style={{ width: '100%', justifyContent: 'center' }}>
        {loading ? (
          <><span className="spinner" />{t(' Analysing…', ' विश्लेषण होत आहे…')}</>
        ) : (
          t('Get Crop Recommendations →', 'पीक शिफारसी मिळवा →')
        )}
      </button>
    </form>
  )
}
