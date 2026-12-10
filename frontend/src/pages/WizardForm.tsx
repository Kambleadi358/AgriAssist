import { useState, useEffect } from 'react'
import { useLang } from '../i18n/LanguageContext'
import WizardStepBar from '../components/WizardStepBar'
import type { WizardStepId } from '../components/WizardStepBar'
import GeolocationButton from '../components/GeolocationButton'
import DemoValuesButton from '../components/DemoValuesButton'
import PlantVigorCard from '../components/PlantVigorCard'
import WhatIfScenarios from '../components/WhatIfScenarios'
import Badge from '../components/Badge'
import WarningBanner from '../components/WarningBanner'
import {
  LocationIcon, SoilIcon, SproutIcon, YieldIcon, FertilizerIcon,
  TrendingUpIcon, DollarIcon, ChevronRightIcon, ChevronLeftIcon, PrinterIcon
} from '../components/Icons'
import { fetchCropsCompare, fetchFullReport, fetchSensorLatest } from '../api'
import type { CropsCompareData, FullReportData, SensorLatestData } from '../types'

const MAHARASHTRA_DISTRICTS = [
  'AMRAVATI','AKOLA','AURANGABAD','BEED','BHANDARA','BULDHANA','CHANDRAPUR',
  'DHULE','GADCHIROLI','GONDIA','HINGOLI','JALGAON','JALNA','KOLHAPUR',
  'LATUR','MUMBAI CITY','MUMBAI SUBURBAN','NAGPUR','NANDED','NANDURBAR',
  'NASHIK','OSMANABAD','PALGHAR','PARBHANI','PUNE','RAIGAD','RATNAGIRI',
  'SANGLI','SATARA','SINDHUDURG','SOLAPUR','THANE','WARDHA','WASHIM','YAVATMAL'
]

interface WizardFormProps {
  onGoHome?: () => void
}

export default function WizardForm({ onGoHome }: WizardFormProps) {
  const { t } = useLang()

  // Wizard Navigation State
  const [currentStep, setCurrentStep] = useState<WizardStepId>(1)
  const [completedSteps, setCompletedSteps] = useState<Set<WizardStepId>>(new Set())

  // Step 1 & 2 Inputs
  const [state] = useState<string>('Maharashtra')
  const [district, setDistrict] = useState<string>('AMRAVATI')
  const [season, setSeason] = useState<string>('Kharif')
  const [areaAcres, setAreaAcres] = useState<number>(2.0)
  const [soilInputMode, setSoilInputMode] = useState<string>('auto')
  const [nVal, setNVal] = useState<string>('')
  const [pVal, setPVal] = useState<string>('')
  const [kVal, setKVal] = useState<string>('')
  const [phVal, setPhVal] = useState<string>('')
  const [isDemoActive, setIsDemoActive] = useState<boolean>(false)

  // Step 3 Selection Data
  const [compareData, setCompareData] = useState<CropsCompareData | null>(null)
  const [selectedCrop, setSelectedCrop] = useState<string>('Soyabean')
  const [loadingCompare, setLoadingCompare] = useState<boolean>(false)

  // Step 4-8 Full Report Data
  const [fullReport, setFullReport] = useState<FullReportData | null>(null)
  const [loadingReport, setLoadingReport] = useState<boolean>(false)

  // Sensor Telemetry State
  const [sensorStatus, setSensorStatus] = useState<SensorLatestData | null>(null)
  const [fetchingSensor, setFetchingSensor] = useState<boolean>(false)
  const [sensorFetchMsg, setSensorFetchMsg] = useState<string | null>(null)

  const applySensorToSoilFields = (data: SensorLatestData, overwriteExisting = false) => {
    const raw = data?.readings_raw
    if (!raw || (data.status !== 'valid' && data.status !== 'stale')) return
    if (overwriteExisting || (!isDemoActive && nVal === '' && pVal === '' && kVal === '')) {
      if (raw.N !== undefined) setNVal(String(raw.N))
      if (raw.P !== undefined) setPVal(String(raw.P))
      if (raw.K !== undefined) setKVal(String(raw.K))
      if (raw.pH !== undefined) setPhVal(String(raw.pH))
      setIsDemoActive(false)
      setSoilInputMode('sensor_latest')
    }
  }

  const handleFetchSensorSoil = () => {
    setFetchingSensor(true)
    setSensorFetchMsg(null)
    fetchSensorLatest(true)
      .then((data) => {
        setSensorStatus(data)
        applySensorToSoilFields(data, true)
        const raw = data?.readings_raw
        if (raw && raw.N !== undefined) {
          setSensorFetchMsg(`✅ Live NPK loaded: N=${raw.N}, P=${raw.P}, K=${raw.K}, pH=${raw.pH ?? '6.8'}`)
        } else {
          setSensorFetchMsg('⚠️ Sensor connected, but no NPK readings found yet.')
        }
      })
      .catch(() => {
        setSensorStatus(null)
        setSensorFetchMsg('❌ Failed to fetch live sensor data.')
      })
      .finally(() => setFetchingSensor(false))
  }

  useEffect(() => {
    fetchSensorLatest()
      .then((data) => {
        setSensorStatus(data)
        applySensorToSoilFields(data, false)
      })
      .catch(() => setSensorStatus(null))
  }, [])

  // Load Multi-Crop Compare Data for Step 3
  const loadCropsCompare = async () => {
    setLoadingCompare(true)
    try {
      const res = await fetchCropsCompare({
        state,
        district,
        season,
        area_acres: areaAcres,
        soil_input_mode: isDemoActive ? 'demo_example' : soilInputMode,
        N: nVal !== '' ? parseFloat(nVal) : null,
        P: pVal !== '' ? parseFloat(pVal) : null,
        K: kVal !== '' ? parseFloat(kVal) : null,
        pH: phVal !== '' ? parseFloat(phVal) : null,
      })
      setCompareData(res)
      if (res.compared_crops && res.compared_crops.length > 0) {
        setSelectedCrop(res.compared_crops[0].crop)
      }
    } catch (err: any) {
      console.error('Crops compare error:', err)
    } finally {
      setLoadingCompare(false)
    }
  }

  // Load Full Report Data for Steps 4-9
  const loadReport = async (cropToFetch?: string) => {
    const targetCrop = cropToFetch ?? selectedCrop
    setLoadingReport(true)
    try {
      const res = await fetchFullReport({
        state,
        district,
        crop: targetCrop,
        season,
        area_acres: areaAcres,
        soil_input_mode: isDemoActive ? 'demo_example' : soilInputMode,
        N: nVal !== '' ? parseFloat(nVal) : null,
        P: pVal !== '' ? parseFloat(pVal) : null,
        K: kVal !== '' ? parseFloat(kVal) : null,
        pH: phVal !== '' ? parseFloat(phVal) : null,
      })
      setFullReport(res)
    } catch (err: any) {
      console.error('Report load error:', err)
    } finally {
      setLoadingReport(false)
    }
  }

  // Navigation handlers
  const handleNext = () => {
    const next = (currentStep + 1) as WizardStepId
    setCompletedSteps((prev) => new Set(prev).add(currentStep))

    if (currentStep === 2) {
      loadCropsCompare()
    } else if (currentStep === 3) {
      loadReport(selectedCrop)
    }

    if (next <= 9) setCurrentStep(next)
  }

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((currentStep - 1) as WizardStepId)
    }
  }

  // Step 4 Fill Demo Values Handler
  const handleFillDemoValues = () => {
    setNVal('30')
    setPVal('25')
    setKVal('20')
    setPhVal('6.8')
    setIsDemoActive(true)
    setSoilInputMode('demo_example')
  }

  const handleManualSoilEdit = (field: 'N' | 'P' | 'K' | 'pH', value: string) => {
    setIsDemoActive(false)
    setSoilInputMode('manual')
    if (field === 'N') setNVal(value)
    if (field === 'P') setPVal(value)
    if (field === 'K') setKVal(value)
    if (field === 'pH') setPhVal(value)
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '1rem' }}>
      {/* Wizard Progress Navigation Bar */}
      <div className="no-print">
        <WizardStepBar
          currentStep={currentStep}
          onSelectStep={(s) => {
            setCurrentStep(s)
            if (s >= 3 && !compareData) loadCropsCompare()
            if (s >= 4 && !fullReport) loadReport()
          }}
          completedSteps={completedSteps}
        />
      </div>

      {/* STEP 1: Location & Farm Details */}
      {currentStep === 1 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <LocationIcon size={22} color="#15803d" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t('Step 1: Location & Farm Details', 'पायरी १: स्थान व शेताचे तपशील')}
            </h2>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label className="form-label">{t('State', 'राज्य')}</label>
            <input type="text" className="form-input" value={state} readOnly style={{ background: '#f8fafc', color: '#64748b' }} />
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label className="form-label">{t('District', 'जिल्हा')}</label>
            <select className="form-input" value={district} onChange={(e) => setDistrict(e.target.value)}>
              {MAHARASHTRA_DISTRICTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            {/* Geolocation Button */}
            <GeolocationButton
              currentDistrict={district}
              onDistrictMatched={(matched) => setDistrict(matched)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label className="form-label">{t('Agronomic Season', 'हंगाम')}</label>
              <select className="form-input" value={season} onChange={(e) => setSeason(e.target.value)}>
                <option value="Kharif">Kharif (पावसाळी)</option>
                <option value="Rabi">Rabi (हिवाळी)</option>
                <option value="Summer">Summer (उन्हाळी)</option>
              </select>
            </div>

            <div>
              <label className="form-label">{t('Farm Land Area (Acres)', 'क्षेत्रफळ (एकरी)')}</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                className="form-input"
                value={areaAcres}
                onChange={(e) => setAreaAcres(Math.max(0.1, parseFloat(e.target.value) || 1.0))}
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Soil Inputs & Sensor Telemetry */}
      {currentStep === 2 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <SoilIcon size={22} color="#15803d" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t('Step 2: Soil Inputs & Live Sensor Telemetry', 'पायरी २: माती मूल्ये व लाइव्ह सेन्सर')}
            </h2>
          </div>

          {/* Demo Values & Fetch Sensor Buttons */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <DemoValuesButton
              isDemoActive={isDemoActive}
              onFillDemo={handleFillDemoValues}
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={handleFetchSensorSoil}
              disabled={fetchingSensor}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                borderColor: '#0284c7',
                background: '#f0f9ff',
                color: '#0369a1',
                fontWeight: 600,
                fontSize: '0.8125rem',
                padding: '0.5rem 1rem',
                cursor: fetchingSensor ? 'wait' : 'pointer'
              }}
            >
              {fetchingSensor
                ? t('⏳ Fetching Live NPK...', '⏳ सेन्सर डेटा आणत आहे...')
                : t('📡 Fetch Live Sensor NPK', '📡 थेट सेन्सर NPK भरा')}
            </button>
          </div>

          {sensorFetchMsg && (
            <div style={{
              fontSize: '0.78rem', fontWeight: 600, padding: '0.4rem 0.75rem',
              borderRadius: '0.4rem', marginBottom: '0.75rem',
              background: '#f0f9ff', border: '1px solid #bae6fd', color: '#0369a1'
            }}>
              {sensorFetchMsg}
            </div>
          )}

          {isDemoActive && (
            <div style={{ marginBottom: '1rem' }}>
              <WarningBanner
                type="purple"
                title={t('Demo Example Values Active', 'प्रात्यक्षिक मूल्ये ॲक्टिव्ह')}
                body={t('Illustrative example numbers (N:30, P:25, K:20, pH:6.8), not actual field measurements. Provenance badge: demo_example.', 'हे प्रात्यक्षिक उदाहरणाचे आकडे आहेत, प्रत्यक्ष शेतातील मोजमाप नाही.')}
              />
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label className="form-label">{t('Nitrogen (N kg/ha)', 'नत्र (N)')}</label>
              <input
                type="number"
                className="form-input"
                placeholder="e.g. 40"
                value={nVal}
                onChange={(e) => handleManualSoilEdit('N', e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">{t('Phosphorus (P kg/ha)', 'स्फुरद (P)')}</label>
              <input
                type="number"
                className="form-input"
                placeholder="e.g. 25"
                value={pVal}
                onChange={(e) => handleManualSoilEdit('P', e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">{t('Potassium (K kg/ha)', 'पालाश (K)')}</label>
              <input
                type="number"
                className="form-input"
                placeholder="e.g. 30"
                value={kVal}
                onChange={(e) => handleManualSoilEdit('K', e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">{t('Soil pH Level', 'सामू (pH)')}</label>
              <input
                type="number"
                step="0.1"
                className="form-input"
                placeholder="e.g. 6.8"
                value={phVal}
                onChange={(e) => handleManualSoilEdit('pH', e.target.value)}
              />
            </div>
          </div>

          {/* Live ThingSpeak Soil Sensor Telemetry Status Card */}
          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', marginTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#1e293b' }}>
                {t('IoT Soil Sensor Feed (ThingSpeak Channel)', 'IoT माती सेन्सर फीड')}
              </span>
              <Badge value={sensorStatus?.provenance ?? 'unconfigured'} />
            </div>

            {sensorStatus?.banner_text && (
              <div style={{ fontSize: '0.75rem', color: '#6b21a8', fontWeight: 600, marginBottom: '0.5rem' }}>
                {sensorStatus.banner_text}
              </div>
            )}

            <div style={{ fontSize: '0.8125rem', color: '#475569' }}>
              {sensorStatus?.readings_converted_kg_ha ? (
                <div>
                  {t('Converted Live Readings:', 'थेट मोजमाप:')} N={sensorStatus.readings_converted_kg_ha.N} kg/ha, P={sensorStatus.readings_converted_kg_ha.P} kg/ha, K={sensorStatus.readings_converted_kg_ha.K} kg/ha
                </div>
              ) : (
                <div>{t('ThingSpeak sensor unconfigured — using fallback baseline.', 'सेन्सर कॉन्फिगर नाही — फॉलबॅक baseline वापरत आहे.')}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Crop Recommendation */}
      {currentStep === 3 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <SproutIcon size={22} color="#15803d" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t('Step 3: Ranked Crop Recommendations', 'पायरी ३: शिफारस केलेली पिके')}
            </h2>
          </div>

          {loadingCompare ? (
            <div className="skeleton" style={{ height: '200px', width: '100%' }} />
          ) : compareData ? (
            <div>
              <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#334155' }}>
                  {t('Ranked Field Crops by Verified Net Profitability', 'निव्वळ नफ्यानुसार शिफारस केलेली पिके')}
                </span>
                <Badge value={compareData.soil_source} prefix="Soil Provenance" />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {compareData.compared_crops.map((c) => {
                  const isSelected = selectedCrop === c.crop
                  const isLoss = (c.total_profit_rs ?? 0) < 0

                  return (
                    <div
                      key={c.crop}
                      onClick={() => {
                        setSelectedCrop(c.crop)
                        loadReport(c.crop)
                      }}
                      style={{
                        padding: '1rem',
                        borderRadius: '0.75rem',
                        border: isSelected ? '2px solid #16a34a' : '1.5px solid #e2e8f0',
                        background: isSelected ? '#f0fdf4' : 'white',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{
                            width: '1.5rem', height: '1.5rem', borderRadius: '50%', background: '#15803d', color: 'white',
                            fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}>
                            {c.rank}
                          </span>
                          <span style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
                            {c.crop} ({c.marathi_name})
                          </span>
                        </div>

                        <div style={{ fontSize: '0.8125rem', color: '#475569', marginTop: '0.25rem' }}>
                          Yield: {c.yield_quintal_per_acre} q/acre | Market Price: ₹{c.market_price_rs_per_quintal ?? 'N/A'}/q
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{
                          fontWeight: 800,
                          fontSize: '1rem',
                          color: isLoss ? '#dc2626' : '#15803d'
                        }}>
                          {isLoss ? `LOSS (₹${Math.abs(c.total_profit_rs ?? 0).toLocaleString('en-IN')})` : `₹${c.total_profit_rs?.toLocaleString('en-IN')}`}
                        </div>
                        <Badge value={c.risk_level} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* STEP 4: Yield Prediction & SHAP */}
      {currentStep === 4 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <YieldIcon size={22} color="#15803d" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t(`Step 4: Yield Prediction for ${selectedCrop}`, `पायरी ४: ${selectedCrop} उत्पादन अंदाज`)}
            </h2>
          </div>

          {loadingReport ? (
            <div className="skeleton" style={{ height: '180px', width: '100%' }} />
          ) : fullReport ? (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                  <div className="data-row-label">{t('Predicted Yield per Acre', 'एकरी उत्पादन')}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#15803d' }}>
                    {fullReport.yield_prediction.yield_quintal_per_acre} q/acre
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                  <div className="data-row-label">{t('Total Farm Yield (' + areaAcres + ' acres)', 'एकूण उत्पादन')}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>
                    {fullReport.yield_prediction.total_yield_quintal} quintals
                  </div>
                </div>
              </div>

              {/* SHAP Feature Contribution Card */}
              <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '0.75rem', border: '1.5px solid #86efac', marginBottom: '1rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#14532d', marginBottom: '0.5rem' }}>
                  {t('XAI SHAP Feature Impact Breakdown (Log-Yield Space)', 'XAI SHAP घटक प्रभाव स्पष्टीकरण')}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {fullReport.yield_prediction.shap_feature_contributions_log?.map((shap, idx) => (
                    <div key={idx} className="data-row" style={{ borderBottom: '1px solid #dcfce7', paddingBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 600, color: '#166534' }}>{shap.feature_group}</span>
                      <span style={{
                        fontWeight: 700,
                        color: shap.shap_value_log_space > 0 ? '#15803d' : '#dc2626'
                      }}>
                        {shap.shap_value_log_space > 0 ? `+${shap.shap_value_log_space}` : shap.shap_value_log_space} ({shap.impact})
                      </span>
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: '0.75rem', color: '#15803d', marginTop: '0.5rem', fontStyle: 'italic' }}>
                  {fullReport.yield_prediction.weather_input_note ?? 'Historical seasonal climate averages.'}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* STEP 5: Fertilizer Recommendation */}
      {currentStep === 5 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <FertilizerIcon size={22} color="#15803d" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t(`Step 5: Agronomic Fertilizer Plan for ${selectedCrop}`, `पायरी ५: खत नियोजन`)}
            </h2>
          </div>

          {loadingReport ? (
            <div className="skeleton" style={{ height: '180px', width: '100%' }} />
          ) : fullReport ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#334155' }}>
                  {t('Nutrient Requirement & Bag Dosage', 'रासायनिक खत मात्रा')}
                </span>
                <Badge value={fullReport.agronomic_nutrient_plan.recommendation_source} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Urea (४६% N)</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                    {fullReport.agronomic_nutrient_plan.recommended_dosage_per_acre.Urea_kg} kg/acre
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>DAP (१८% N + ४६% P)</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                    {fullReport.agronomic_nutrient_plan.recommended_dosage_per_acre.DAP_kg} kg/acre
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '0.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>MOP (६०% K)</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                    {fullReport.agronomic_nutrient_plan.recommended_dosage_per_acre.MOP_kg} kg/acre
                  </div>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.875rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
                <div style={{ fontWeight: 700, fontSize: '0.8125rem', color: '#334155', marginBottom: '0.25rem' }}>
                  {t('Application Schedule:', 'खत देण्याची वेळ:')}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#475569' }}>
                  {fullReport.agronomic_nutrient_plan.application_timing_english}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* STEP 6: Market Price Analysis */}
      {currentStep === 6 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <TrendingUpIcon size={22} color="#15803d" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t(`Step 6: Market Price Analysis for ${selectedCrop}`, `पायरी ६: बाजारभाव अंदाज`)}
            </h2>
          </div>

          {loadingReport ? (
            <div className="skeleton" style={{ height: '140px', width: '100%' }} />
          ) : fullReport ? (
            <div>
              <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '0.75rem', border: '1.5px solid #86efac', marginBottom: '1rem' }}>
                <div className="data-row-label">{t('Predicted Harvest Market Price', 'अंदाजित बाजारभाव')}</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#15803d' }}>
                  ₹{fullReport.profitability.market_price_rs_per_quintal ?? 'N/A'} / quintal
                </div>
                <div style={{ fontSize: '0.75rem', color: '#166534', marginTop: '0.25rem' }}>
                  {t(`Source: ${fullReport.profitability.price_source ?? 'Mandi AGMARKNET baseline'}`, `उगम: ${fullReport.profitability.price_source ?? 'मंडी बाजारभाव'}`)}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* STEP 7: Profitability & Economic Analysis */}
      {currentStep === 7 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <DollarIcon size={22} color="#15803d" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t(`Step 7: Economic Profitability Analysis`, `पायरी ७: आर्थिक नफा विश्लेषण`)}
            </h2>
          </div>

          {loadingReport ? (
            <div className="skeleton" style={{ height: '180px', width: '100%' }} />
          ) : fullReport ? (
            <div>
              {/* Main Net Profit Highlight Card */}
              <div style={{
                background: (fullReport.profitability.total_profit_rs ?? 0) < 0 ? '#fef2f2' : '#f0fdf4',
                border: (fullReport.profitability.total_profit_rs ?? 0) < 0 ? '2px solid #fca5a5' : '2px solid #86efac',
                padding: '1.25rem',
                borderRadius: '0.875rem',
                marginBottom: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: (fullReport.profitability.total_profit_rs ?? 0) < 0 ? '#991b1b' : '#14532d' }}>
                    {(fullReport.profitability.total_profit_rs ?? 0) < 0 ? t('ESTIMATED NET LOSS', 'अंदाजित तोटा (LOSS)') : t('ESTIMATED NET PROFIT', 'अंदाजित निव्वळ नफा')}
                  </div>
                  <div style={{
                    fontSize: '2rem',
                    fontWeight: 900,
                    color: (fullReport.profitability.total_profit_rs ?? 0) < 0 ? '#dc2626' : '#15803d'
                  }}>
                    {(fullReport.profitability.total_profit_rs ?? 0) < 0
                      ? `LOSS (₹${Math.abs(fullReport.profitability.total_profit_rs ?? 0).toLocaleString('en-IN')})`
                      : `₹${fullReport.profitability.total_profit_rs?.toLocaleString('en-IN')}`}
                  </div>
                </div>

                <Badge value={fullReport.profitability.risk_level} />
              </div>

              <div className="data-row">
                <span className="data-row-label">{t('Total Gross Revenue', 'एकूण उत्पन्न')}</span>
                <span className="data-row-value">₹{fullReport.profitability.total_revenue_rs?.toLocaleString('en-IN')}</span>
              </div>
              <div className="data-row">
                <span className="data-row-label">{t('Total Cultivation Cost (C2)', 'एकूण लागवड खर्च (C2)')}</span>
                <span className="data-row-value">₹{fullReport.profitability.total_cost_rs?.toLocaleString('en-IN')}</span>
              </div>
              <div className="data-row">
                <span className="data-row-label">{t('Financial Return on Investment (ROI)', 'परतावा (ROI)')}</span>
                <span className="data-row-value">{fullReport.profitability.roi_percent}%</span>
              </div>

              {/* Total Cultivation Cost C2 Explanation */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderLeft: '4px solid #0284c7',
                padding: '0.75rem',
                borderRadius: '0.5rem',
                marginTop: '1rem',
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
          ) : null}
        </div>
      )}

      {/* STEP 8: Risk & What-If Scenarios */}
      {currentStep === 8 && fullReport && (
        <div>
          {/* Plant Vigor Index Card (Step 5 Module Integration) */}
          <PlantVigorCard />

          <WhatIfScenarios report={fullReport} />
        </div>
      )}

      {/* STEP 9: Final Decision Summary Screen (All details from location entering to final predictions & financial/XAI) */}
      {currentStep === 9 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }} className="no-print">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t('Step 9: Consolidated Decision Summary Report', 'पायरी ९: अंतिम निर्णय सारांश अहवाल')}
            </h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {onGoHome && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onGoHome}
                  style={{ fontSize: '0.8125rem', padding: '0.5rem 1rem', fontWeight: 700 }}
                >
                  🏠 {t('Go to Home Page', 'मुख्य पृष्ठावर जा')}
                </button>
              )}
              <button
                type="button"
                className="btn-primary"
                onClick={() => window.print()}
                style={{ fontSize: '0.8125rem', padding: '0.5rem 1rem' }}
              >
                <PrinterIcon size={16} />
                {t('Save as PDF / Print Report', 'PDF सेव्ह करा / प्रिंट')}
              </button>
            </div>
          </div>

          {loadingReport ? (
            <div className="skeleton" style={{ height: '350px', width: '100%' }} />
          ) : fullReport ? (
            <div className="card" style={{ padding: '1.5rem', background: 'white' }}>
              
              {/* HEADER LOGO & SUMMARY */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <h1 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#14532d', margin: 0 }}>
                    AgriAssist-XAI Advisory Report
                  </h1>
                  <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}>
                    {fullReport.request_summary.district}, {fullReport.request_summary.state} | {fullReport.request_summary.season} Season | {fullReport.request_summary.area_acres} Acres
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.125rem', fontWeight: 800, color: '#15803d' }}>
                    {fullReport.request_summary.crop}
                  </div>
                  <Badge value={fullReport.profitability.risk_level} />
                </div>
              </div>

              {/* 1. LOCATION & FARM INPUTS BREAKDOWN */}
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
                  {t('1. Input Location & Farm Profile Details', '१. ठिकाण व शेती माहिती तपशील')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem', fontSize: '0.8125rem' }}>
                  <div>
                    <span style={{ color: '#64748b', display: 'block' }}>{t('State & District', 'राज्य व जिल्हा')}</span>
                    <strong>{state}, {district}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block' }}>{t('Season & Area', 'हंगाम व क्षेत्र')}</span>
                    <strong>{season} ({areaAcres} Acres)</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block' }}>{t('Soil N-P-K (kg/ha)', 'माती NPK')}</span>
                    <strong>{nVal || 'Auto'} N, {pVal || 'Auto'} P, {kVal || 'Auto'} K</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block' }}>{t('Soil pH', 'सामू pH')}</span>
                    <strong>{phVal || 'Auto (6.8)'}</strong>
                  </div>
                </div>
              </div>

              {/* 2. PLANT VIGOR REMOTE SENSING BANNER */}
              <PlantVigorCard />

              {/* 3. CONSOLIDATED YIELD & FINANCIAL METRICS */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #bbf7d0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 700 }}>{t('PREDICTED YIELD', 'अंदाजित उत्पादन')}</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#14532d', marginTop: '0.25rem' }}>
                    {fullReport.yield_prediction.total_yield_quintal} q
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#15803d' }}>
                    ({fullReport.yield_prediction.yield_quintal_per_acre} q/acre)
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>{t('MARKET PRICE', 'बाजारभाव')}</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', marginTop: '0.25rem' }}>
                    ₹{fullReport.profitability.market_price_rs_per_quintal ?? 'N/A'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                    Per Quintal ({fullReport.profitability.price_source ?? 'HGB Model'})
                  </div>
                </div>

                <div style={{
                  background: (fullReport.profitability.total_profit_rs ?? 0) < 0 ? '#fef2f2' : '#f0fdf4',
                  padding: '1rem',
                  borderRadius: '0.75rem',
                  border: (fullReport.profitability.total_profit_rs ?? 0) < 0 ? '1px solid #fca5a5' : '1px solid #86efac'
                }}>
                  <div style={{ fontSize: '0.75rem', color: (fullReport.profitability.total_profit_rs ?? 0) < 0 ? '#991b1b' : '#14532d', fontWeight: 700 }}>
                    {(fullReport.profitability.total_profit_rs ?? 0) < 0 ? t('ESTIMATED LOSS', 'अंदाजित तोटा') : t('ESTIMATED NET PROFIT', 'निव्वळ नफा')}
                  </div>
                  <div style={{
                    fontSize: '1.35rem',
                    fontWeight: 900,
                    color: (fullReport.profitability.total_profit_rs ?? 0) < 0 ? '#dc2626' : '#15803d',
                    marginTop: '0.25rem'
                  }}>
                    {(fullReport.profitability.total_profit_rs ?? 0) < 0
                      ? `LOSS (₹${Math.abs(fullReport.profitability.total_profit_rs ?? 0).toLocaleString('en-IN')})`
                      : `₹${fullReport.profitability.total_profit_rs?.toLocaleString('en-IN')}`}
                  </div>
                </div>
              </div>

              {/* 4. PROFITABILITY & C2 COST BREAKDOWN */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div className="data-row">
                  <span className="data-row-label">{t('Total Gross Revenue', 'एकूण उत्पन्न')}</span>
                  <span className="data-row-value">₹{fullReport.profitability.total_revenue_rs?.toLocaleString('en-IN')}</span>
                </div>
                <div className="data-row">
                  <span className="data-row-label">{t('Total Cultivation Cost (C2)', 'एकूण लागवड खर्च (C2)')}</span>
                  <span className="data-row-value">₹{fullReport.profitability.total_cost_rs?.toLocaleString('en-IN')} (₹{fullReport.profitability.cost_c2_rs_per_acre}/acre)</span>
                </div>
                <div className="data-row">
                  <span className="data-row-label">{t('Financial Return on Investment (ROI)', 'परतावा (ROI)')}</span>
                  <span className="data-row-value">{fullReport.profitability.roi_percent}%</span>
                </div>

                {/* Total Cultivation Cost C2 Explanation */}
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #0284c7',
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  marginTop: '0.75rem',
                  fontSize: '0.78rem',
                  color: '#334155',
                  lineHeight: 1.5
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

              {/* 5. FERTILIZER SUMMARY BOX */}
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#1e293b', marginBottom: '0.5rem' }}>
                  {t('Recommended Fertilizer Dosage Plan', 'रासायनिक खत मात्रा')}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#475569' }}>
                  Urea: {fullReport.agronomic_nutrient_plan.recommended_dosage_per_acre.Urea_kg} kg/acre | DAP: {fullReport.agronomic_nutrient_plan.recommended_dosage_per_acre.DAP_kg} kg/acre | MOP: {fullReport.agronomic_nutrient_plan.recommended_dosage_per_acre.MOP_kg} kg/acre
                </div>
              </div>

              {/* 6. WHAT-IF SCENARIOS SIMULATOR */}
              <WhatIfScenarios report={fullReport} />

              <div style={{ fontSize: '0.75rem', color: '#94a3b8', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', textAlign: 'center' }}>
                AgriAssist-XAI Autonomous Advisory Report · Prepared for {fullReport.request_summary.district} farmer
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Navigation Buttons (Prev / Next / Go Home) */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handlePrev}
            disabled={currentStep === 1}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <ChevronLeftIcon size={16} />
            {t('Previous Step', 'मागील पायरी')}
          </button>

          {onGoHome && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onGoHome}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}
            >
              🏠 {t('Go to Home Page', 'मुख्य पृष्ठावर जा')}
            </button>
          )}
        </div>

        {currentStep < 9 ? (
          <button
            type="button"
            className="btn-primary"
            onClick={handleNext}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {t('Next Step', 'पुढील पायरी')}
            <ChevronRightIcon size={16} />
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary"
            onClick={() => window.print()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <PrinterIcon size={16} />
            {t('Print / Save PDF', 'प्रिंट / PDF सेव्ह करा')}
          </button>
        )}
      </div>
    </div>
  )
}
