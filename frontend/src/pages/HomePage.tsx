import { useState } from 'react'
import { useLang } from '../i18n/LanguageContext'
import {
  TrendingUpIcon,
  ShieldAlertIcon,
  SparklesIcon,
  ChevronRightIcon,
  LocationIcon
} from '../components/Icons'

interface Props {
  onStartDSS: () => void
  onStartRootAnalysis?: () => void
}

export default function HomePage({ onStartDSS, onStartRootAnalysis }: Props) {
  const { t } = useLang()
  const [selectedDistrict, setSelectedDistrict] = useState('Amravati')

  const sampleDistricts: Record<string, { sqi: string; topCrop: string; avgRain: string; soilType: string }> = {
    Amravati: { sqi: '68.5 / 100 (Moderate)', topCrop: 'Soyabean & Cotton', avgRain: '845 mm', soilType: 'Deep Black Cotton Soil (Vertisols)' },
    Nagpur: { sqi: '72.0 / 100 (Good)', topCrop: 'Citrus & Soyabean', avgRain: '1050 mm', soilType: 'Clay Loam / Black Soil' },
    Pune: { sqi: '76.4 / 100 (High)', topCrop: 'Sugarcane & Vegetables', avgRain: '720 mm', soilType: 'Medium Black / Alluvial' },
    Nashik: { sqi: '74.1 / 100 (Good)', topCrop: 'Grapes & Onion', avgRain: '810 mm', soilType: 'Red Loamy & Black' },
    Aurangabad: { sqi: '64.2 / 100 (Fair)', topCrop: 'Cotton & Bajra', avgRain: '675 mm', soilType: 'Shallow Medium Black' }
  }

  const currentDist = sampleDistricts[selectedDistrict] || sampleDistricts['Amravati']

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* ── HERO BANNER ── */}
      <section style={{
        background: 'linear-gradient(135deg, #064e3b 0%, #14532d 50%, #166534 100%)',
        borderRadius: '1.25rem',
        padding: '3rem 2rem',
        color: 'white',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        position: 'relative',
        overflow: 'hidden',
        marginBottom: '2.5rem'
      }}>
        {/* Background glow graphics */}
        <div style={{
          position: 'absolute', top: '-20%', right: '-10%', width: '400px', height: '400px',
          borderRadius: '50%', background: 'radial-gradient(circle, rgba(74,222,128,0.15) 0%, rgba(0,0,0,0) 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ maxWidth: '850px', position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            background: 'rgba(255, 255, 255, 0.12)', border: '1px solid rgba(255, 255, 255, 0.2)',
            padding: '0.35rem 0.85rem', borderRadius: '9999px', fontSize: '0.8125rem',
            fontWeight: 700, letterSpacing: '0.03em', marginBottom: '1.25rem'
          }}>
            <SparklesIcon size={16} color="#4ade80" />
            <span>{t('XAI-POWERED PRECISION DECISION SUPPORT SYSTEM', 'XAI-संचालित अचूक शेती निर्णय प्रणाली')}</span>
          </div>

          <h1 style={{
            fontSize: '2.5rem', fontWeight: 900, lineHeight: 1.15, marginBottom: '1rem',
            letterSpacing: '-0.02em', textShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}>
            {t(
              'AgriAssist-XAI: Smart Farm Advisory, Yield & Profitability Forecasting',
              'ॲग्रीअसिस्ट-XAI: पिकांची निवड, उत्पादन आणि नफा अंदाज सल्लागार'
            )}
          </h1>

          <p style={{
            fontSize: '1.05rem', lineHeight: 1.6, color: '#dcfce7', marginBottom: '2rem',
            fontWeight: 400, maxWidth: '750px'
          }}>
            {t(
              'Integrated decision support system combining ICAR agronomic rules, canonical XGBoost yield predictions with SHAP explainable AI, CACP Cost of Cultivation (C2), market price modeling, and GY-33 optical RGB root health diagnostics.',
              'मृदा आरोग्य, हवामान, बाजारातील भाव, GY-33 मुळांचे आरोग्य विश्लेषण आणि ICAR तत्त्वांवर आधारित वैज्ञानिकांसारखा सल्ला.'
            )}
          </p>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              onClick={onStartDSS}
              style={{
                background: '#22c55e',
                color: '#052e16',
                fontWeight: 900,
                fontSize: '1.05rem',
                padding: '0.9rem 2rem',
                borderRadius: '0.75rem',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 10px 15px -3px rgba(34, 197, 94, 0.4)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.625rem',
                transition: 'transform 0.15s ease, background-color 0.15s ease'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <span>{t('Launch Advisory DSS', 'सल्लागार निर्णय प्रणाली सुरू करा')}</span>
              <ChevronRightIcon size={20} color="#052e16" />
            </button>

            {onStartRootAnalysis && (
              <button
                onClick={onStartRootAnalysis}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  color: 'white',
                  fontWeight: 800,
                  fontSize: '1rem',
                  padding: '0.9rem 1.75rem',
                  borderRadius: '0.75rem',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'transform 0.15s ease, background-color 0.15s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)')}
              >
                <span>🌱 {t('Plant Vigor Module (GY-33 ExG)', 'GY-33 वनस्पती विगोर मॉड्युल')}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ── CORE CAPABILITIES GRID ── */}
      <section style={{ marginBottom: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
            {t('Core Platform Capabilities', 'मुख्य प्लॅटफॉर्म वैशिष्ट्ये')}
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.95rem' }}>
            {t('End-to-end transparent advisory grounded in Indian agricultural statistics and explainable machine learning', 'भारतीय कृषी सांख्यिकी आणि स्पष्टीकरणयोग्य AI वर आधारित संपूर्ण पारदर्शक सल्ला')}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
          
          {/* Feature 1 */}
          <div className="card" style={{ transition: 'transform 0.2s', borderTop: '4px solid #16a34a' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '0.625rem', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <SparklesIcon size={24} color="#15803d" />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
              {t('Smart Crop Recommendation', 'स्मार्ट पीक निवड शिफारस')}
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.6 }}>
              {t(
                'Evaluates soil N-P-K, pH, and historical district climate baselines to rank optimal Kharif and Rabi crops with ICAR agronomic alignment.',
                'मातीतील NPK, pH आणि हवामानाचा वापर करून सर्वात जास्त उत्पादन देणाऱ्या पिकांची निवड.'
              )}
            </p>
          </div>

          {/* Feature 2 */}
          <div className="card" style={{ transition: 'transform 0.2s', borderTop: '4px solid #0284c7' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '0.625rem', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <TrendingUpIcon size={24} color="#0369a1" />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
              {t('XGBoost Yield & SHAP XAI', 'उत्पादन अंदाज आणि SHAP स्पष्टीकरण')}
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.6 }}>
              {t(
                'Predicts expected yield (q/acre) using canonical XGBoost (R²=0.920) and surfaces exact feature contribution logs via TreeExplainer SHAP bars.',
                'कॅनोकल XGBoost द्वारे अचूक उत्पादन अंदाज आणि प्रत्येक घटकाचा प्रभाव दाखवणारे SHAP ग्राफ.'
              )}
            </p>
          </div>

          {/* Feature 3 */}
          <div className="card" style={{ transition: 'transform 0.2s', borderTop: '4px solid #d97706' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '0.625rem', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <ShieldAlertIcon size={24} color="#b45309" />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
              {t('C2 Cultivation Cost & Net Profit', 'C2 एकूण लागवड खर्च व नफा')}
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.6 }}>
              {t(
                'Computes net profit and ROI using DES CACP Comprehensive Cultivation Cost (C2) and HistGradientBoosting market price forecasts with price crash stress tests.',
                'CACP मान्यताप्राप्त C2 एकूण खर्च व बाजारभावाच्या आधारे निव्वळ नफा आणि ROI चे विश्लेषण.'
              )}
            </p>
          </div>

          {/* Feature 4 */}
          <div className="card" style={{ transition: 'transform 0.2s', borderTop: '4px solid #9333ea' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '0.625rem', background: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <LocationIcon size={24} color="#7e22ce" />
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.5rem' }}>
              {t('IoT Sensors & Provenance Badging', 'IoT सेन्सर आणि विश्वासार्हता ग्रेड')}
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.6 }}>
              {t(
                'Integrates ThingSpeak IoT soil NPK feeds, ExG plant vigor camera proxies, and attaches strict confidence grades to all inputs.',
                'ThingSpeak लाइव्ह सेन्सर, ExG वनस्पती आरोग्य निर्देशांक आणि पारदर्शक माहिती उगम ग्रेड.'
              )}
            </p>
          </div>

        </div>
      </section>

      {/* ── QUICK DISTRICT BASELINE LOOKUP PREVIEW ── */}
      <section style={{
        background: 'white', borderRadius: '1rem', padding: '1.75rem',
        border: '1px solid #e2e8f0', marginBottom: '3rem',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {t('District Soil & Climate Baseline Preview', 'जिल्हानुसार माती व हवामान बेसलाइन पूर्वदृश्य')}
            </h3>
            <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: 0 }}>
              {t('Select a district to preview regional Soil Quality Index (SQI) and rainfall baseline', 'जिल्हा निवडून तेथील माती गुणवत्ता निर्देशांक व सरासरी पाऊस पहा')}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {Object.keys(sampleDistricts).map(d => (
              <button
                key={d}
                onClick={() => setSelectedDistrict(d)}
                style={{
                  padding: '0.4rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.8125rem',
                  fontWeight: 600, border: '1px solid',
                  borderColor: selectedDistrict === d ? '#15803d' : '#cbd5e1',
                  background: selectedDistrict === d ? '#f0fdf4' : 'white',
                  color: selectedDistrict === d ? '#166534' : '#475569',
                  cursor: 'pointer'
                }}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', background: '#f8fafc', padding: '1.25rem', borderRadius: '0.75rem', border: '1px solid #f1f5f9' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>{t('District', 'जिल्हा')}</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>{selectedDistrict}, Maharashtra</div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>{t('Soil Quality Index (SQI)', 'माती गुणवत्ता निर्देशांक')}</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#15803d' }}>{currentDist.sqi}</div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>{t('Dominant Crops', 'प्रमुख पिके')}</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0369a1' }}>{currentDist.topCrop}</div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>{t('Avg Seasonal Rainfall', 'सरासरी हंगामी पाऊस')}</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#b45309' }}>{currentDist.avgRain}</div>
          </div>
        </div>
      </section>

      {/* ── FOOTER CTA BANNER ── */}
      <section style={{
        background: 'linear-gradient(90deg, #f0fdf4 0%, #e0f2fe 100%)',
        borderRadius: '1rem', padding: '2rem', border: '1px solid #bbf7d0',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem'
      }}>
        <div>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#14532d', marginBottom: '0.35rem' }}>
            {t('Ready for Precision Farm Advisory?', 'शेतासाठी शास्त्रीय सल्ला हवा आहे का?')}
          </h3>
          <p style={{ color: '#334155', fontSize: '0.9rem', margin: 0 }}>
            {t('Enter your location and soil parameters to receive personalized crop, yield, and financial recommendations.', 'तुमचा जिल्हा आणि मातीची माहिती प्रविष्ट करून त्वरित सल्ला मिळवा.')}
          </p>
        </div>

        <button
          onClick={onStartDSS}
          className="btn-primary"
          style={{
            padding: '0.85rem 1.75rem', fontSize: '1rem', fontWeight: 800,
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            boxShadow: '0 4px 6px -1px rgba(22, 101, 52, 0.2)'
          }}
        >
          <span>{t('Launch Advisory DSS', 'सल्लागार DSS सुरू करा')}</span>
          <ChevronRightIcon size={18} color="white" />
        </button>
      </section>

    </div>
  )
}
