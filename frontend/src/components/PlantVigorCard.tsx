import { useEffect, useState } from 'react'
import { fetchPlantVigorLatest } from '../api'
import type { PlantVigorData } from '../types'
import { ActivityIcon, AlertTriangleIcon, RefreshIcon } from './Icons'
import Badge from './Badge'
import { useLang } from '../i18n/LanguageContext'

export default function PlantVigorCard() {
  const { t } = useLang()
  const [vigor, setVigor] = useState<PlantVigorData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await fetchPlantVigorLatest()
      setVigor(data)
    } catch {
      setVigor(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  if (loading) {
    return (
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <ActivityIcon size={18} color="#0284c7" />
          <span style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Plant Vigor Index (RGB Proxy)</span>
        </div>
        <div className="skeleton" style={{ height: '60px', width: '100%' }} />
      </div>
    )
  }

  const isConfigured = vigor?.is_configured ?? false
  const score = vigor?.vigor_index_experimental ?? null
  const exg = vigor?.exg ?? null
  const isSimulated = vigor?.is_simulated ?? false

  return (
    <div className="card" style={{
      marginBottom: '1.25rem',
      borderLeft: '4px solid #0284c7',
      background: isSimulated ? '#faf5ff' : 'white'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ActivityIcon size={18} color="#0284c7" />
            <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#0f172a' }}>
              Plant Vigor Index (RGB Proxy)
            </span>
          </div>
          <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
            {t('Excess Green Index (ExG = 2G - R - B) Normalized 0-100', 'अतिरिक्त हिरवा निर्देशांक (ExG) ०-१००')}
          </span>
        </div>
        <button className="btn-icon" onClick={loadData} title="Refresh vigor reading" style={{ padding: '0.35rem' }}>
          <RefreshIcon size={14} />
        </button>
      </div>

      {/* Experimental Warning Banner */}
      <div style={{
        background: '#fffbe6',
        border: '1px solid #ffe58f',
        borderRadius: '0.5rem',
        padding: '0.625rem 0.75rem',
        marginBottom: '0.875rem',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.5rem'
      }}>
        <AlertTriangleIcon size={16} color="#d48806" />
        <div style={{ fontSize: '0.75rem', color: '#873800', lineHeight: 1.4 }}>
          <strong>{t('Experimental Feature:', 'प्रयोगात्मक वैशिष्ट्य:')}</strong>{' '}
          {vigor?.warning_english ?? t('Not a validated agronomic measurement. Informational canopy greenness proxy only.', 'अधिकृत कृषी मोजमाप नाही. केवळ माहितीसाठी canopy greenness आहे.')}
        </div>
      </div>

      {!isConfigured ? (
        <div style={{ padding: '0.75rem', background: '#f8fafc', borderRadius: '0.5rem', fontSize: '0.8125rem', color: '#64748b' }}>
          <div style={{ fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
            {t('RGB Optical Sensor Not Configured', 'RGB ऑप्टिकल सेन्सर कॉन्फिगर केलेले नाही')}
          </div>
          {t('Configure THINGSPEAK_VIGOR_CHANNEL_ID in .env to connect live TCS34725 color sensor feed.', '.env मध्ये THINGSPEAK_VIGOR_CHANNEL_ID कॉन्फिगर करा.')}
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
            <div style={{
              fontSize: '1.75rem',
              fontWeight: 800,
              color: score !== null ? (score >= 70 ? '#166534' : score >= 40 ? '#854d0e' : '#991b1b') : '#64748b'
            }}>
              {score !== null ? `${score} / 100` : 'N/A'}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Badge value={vigor?.confidence_grade ?? 'EXPERIMENTAL'} />
                {score !== null && (
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.5rem',
                    borderRadius: '0.25rem',
                    background: (vigor?.vigor_tier === 'GOOD' || score >= 70) ? '#dcfce7' : (vigor?.vigor_tier === 'MODERATE' || score >= 40) ? '#fef9c3' : '#fee2e2',
                    color: (vigor?.vigor_tier === 'GOOD' || score >= 70) ? '#166534' : (vigor?.vigor_tier === 'MODERATE' || score >= 40) ? '#854d0e' : '#991b1b',
                    border: '1px solid currentColor'
                  }}>
                    {vigor?.vigor_tier ?? (score >= 70 ? 'GOOD' : score >= 40 ? 'MODERATE' : 'BAD')}
                  </span>
                )}
              </div>
              {isSimulated && (
                <div style={{ fontSize: '0.6875rem', color: '#6b21a8', fontWeight: 600, marginTop: '0.2rem' }}>
                  {t('SIMULATED DATA BANNER ACTIVE', 'सिम्युलेटेड डेटा ॲक्टिव्ह')}
                </div>
              )}
            </div>
          </div>

          <div className="data-row">
            <span className="data-row-label">{t('Excess Green Index (ExG)', 'अतिरिक्त हिरवा निर्देशांक (ExG)')}</span>
            <span className="data-row-value">{exg !== null ? exg : 'N/A'}</span>
          </div>
          <div className="data-row">
            <span className="data-row-label">{t('Raw RGB Channels (R, G, B)', 'आरजीबी (R, G, B)')}</span>
            <span className="data-row-value">
              {vigor?.R !== undefined ? `R:${vigor.R}, G:${vigor.G}, B:${vigor.B}` : 'N/A'}
            </span>
          </div>

          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.5rem', fontStyle: 'italic' }}>
            {t('Note: Plant vigor data is strictly informational and does NOT alter yield or net profit predictions.', 'टीप: वनस्पती विगोर डेटा केवळ माहितीसाठी आहे आणि उत्पादन किंवा नफ्यावर परिणाम करत नाही.')}
          </div>
        </div>
      )}
    </div>
  )
}
