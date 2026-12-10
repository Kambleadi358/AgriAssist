import { useState, useEffect } from 'react'
import type { CropRecommendationData, CropRecommendation, InputParams, CropsCompareData, ComparedCropItem } from '../types'
import WarningBanner from '../components/WarningBanner'
import Badge from '../components/Badge'
import { useLang } from '../i18n/LanguageContext'
import { fetchCropsCompare } from '../api'

const CROP_EMOJI: Record<string, string> = {
  Wheat: '🌾', Soyabean: '🫘', Cotton: '🪴', 'Jowar(Sorghum)': '🌽',
  'Arhar (Tur/Red Gram)(Whole)': '🫛', Rice: '🌾', Maize: '🌽',
  Banana: '🍌', Mango: '🥭', Orange: '🍊', Papaya: '🍈', Coconut: '🥥',
  Coffee: '☕', Grapes: '🍇', Watermelon: '🍉', Muskmelon: '🍈',
  Pomegranate: '🍎', Lentil: '🫘', Chickpea: '🫘', Jute: '🌿',
  Blackgram: '🫘', Mungbean: '🫘', Mothbeans: '🫘', Kidneybeans: '🫘',
  Pigeonpeas: '🫘',
}

interface Props {
  data: CropRecommendationData
  params: InputParams
  onSelect: (crop: CropRecommendation, params: InputParams) => void
  onBack: () => void
}

function Rs(amount: number | null | undefined): string {
  if (amount == null) return 'N/A'
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

export default function RecommendationList({ data, params, onSelect, onBack }: Props) {
  const { t, lang } = useLang()
  const {
    recommendations,
    confidence_warning,
    known_limitations,
    soil_source,
    confidence_grade,
    out_of_coverage,
    requires_soil_test,
    explanation_english,
    explanation_marathi,
  } = data

  const [compareData, setCompareData] = useState<CropsCompareData | null>(null)
  const [loadingCompare, setLoadingCompare] = useState(false)

  useEffect(() => {
    loadCompare()
  }, [params.district, params.season, params.area_acres])

  async function loadCompare() {
    setLoadingCompare(true)
    try {
      const res = await fetchCropsCompare({
        state: params.state,
        district: params.district,
        season: params.season,
        area_acres: params.area_acres,
        soil_input_mode: params.soil_input_mode,
        N: params.N,
        P: params.P,
        K: params.K,
        pH: params.pH,
      })
      setCompareData(res)
    } catch (err) {
      console.error('Failed to load crop compare data:', err)
    } finally {
      setLoadingCompare(false)
    }
  }

  return (
    <div>
      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <button className="btn-icon" onClick={onBack} aria-label="Back to input form" title="Back">
          ←
        </button>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#14532d' }}>
            {t('Crop Advisory & Ranking', 'पीक शिफारसी व क्रमवारी')}
          </h2>
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>
            {params.district} · {params.season} · {params.area_acres} {t('acres', 'एकर')}
          </p>
        </div>
      </div>

      {/* ── Out-of-coverage alert ── */}
      {out_of_coverage && (
        <div className="error-banner" style={{ marginBottom: '0.875rem' }} role="alert">
          <span style={{ fontSize: '1.1rem' }}>🚫</span>
          <div>
            <div className="error-banner-title">{t('Outside Model Coverage', 'मॉडेल कव्हरेजबाहेर')}</div>
            <p className="error-banner-body">
              {t(
                'This district / season combination falls outside the model\'s training data.',
                'हे जिल्हा / हंगाम संयोजन मॉडेलच्या प्रशिक्षण डेटाच्या बाहेर आहे.'
              )}
            </p>
          </div>
        </div>
      )}

      {/* ── Confidence warning ── */}
      {confidence_warning && (
        <>
          <WarningBanner
            title={t('Confidence Warning', 'आत्मविश्वास चेतावणी')}
            body={confidence_warning}
          />
          <div style={{ height: '0.75rem' }} />
        </>
      )}

      {requires_soil_test && (
        <>
          <WarningBanner
            title={t('Soil Test Recommended', 'माती चाचणी आवश्यक')}
            body={t(
              'No measured soil card provided. Advice is based on district-level aggregated estimates.',
              'माती परीक्षण अहवाल उपलब्ध नाही. अंदाज जिल्हा पातळीवरील सरासरीवर आधारित आहेत.'
            )}
          />
          <div style={{ height: '0.75rem' }} />
        </>
      )}

      {/* ── Data source badges ── */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <Badge value={soil_source} prefix={t('soil', 'माती')} />
        <Badge value={confidence_grade} prefix={t('grade', 'दर्जा')} />
      </div>

      {/* ══════════════════════════════════════════════════════════
          PRIMARY VIEW — Crop Profitability Decision Ranking (/crops/compare)
      ══════════════════════════════════════════════════════════ */}
      <div className="card" style={{ marginBottom: '1.5rem', border: '1.5px solid #16a34a', background: '#f0fdf4' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#15803d', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              PRIMARY DECISION RANKING
            </span>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#14532d' }}>
              🎯 {t('Verified Net Profit Ranking (Regional Crops)', 'प्रमाणित निव्वळ नफा क्रमवारी')}
            </h3>
          </div>
          <span className="badge badge-green" style={{ fontSize: '0.6875rem' }}>Full Pipeline</span>
        </div>

        {loadingCompare ? (
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', color: '#64748b', fontSize: '0.85rem' }}>
            <span className="spinner" /> {t('Calculating verified profitability for field crops…', 'हंगामी पिकांच्या निव्वळ नफ्याची पुनर्गणना होत आहे…')}
          </div>
        ) : compareData && compareData.compared_crops ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {compareData.compared_crops.map((item: ComparedCropItem) => {
              const emoji = CROP_EMOJI[item.crop] ?? CROP_EMOJI[item.canonical_crop] ?? '🌱'
              const riskBadgeClass = item.risk_level === 'Low' ? 'badge-green' : item.risk_level === 'Medium' || item.risk_level === 'Moderate' ? 'badge-amber' : 'badge-red'
              const isProfitAvailable = item.profitability_available

              return (
                <div
                  key={item.crop}
                  style={{
                    background: 'white',
                    borderRadius: '0.5rem',
                    padding: '0.875rem',
                    border: '1px solid #cbd5e1',
                    cursor: 'pointer',
                    transition: 'transform 0.15s ease'
                  }}
                  onClick={() => onSelect({
                    rank: item.rank,
                    crop_raw_name: item.crop,
                    crop_canonical_name: item.canonical_crop,
                    crop_marathi_name: item.marathi_name,
                    confidence_score: 0.95,
                    confidence_percent: 95.0
                  }, params)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '1.5rem' }}>{emoji}</span>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#14532d' }}>
                          #{item.rank} {lang === 'mr' ? item.marathi_name : item.crop}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Yield: {item.yield_quintal_per_acre} q/ac · Price: {isProfitAvailable ? Rs(item.market_price_rs_per_quintal) : 'N/A'}/q
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      {isProfitAvailable ? (
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '1rem', color: (item.profit_rs_per_acre || 0) >= 0 ? '#15803d' : '#dc2626' }}>
                            {Rs(item.profit_rs_per_acre)}/ac
                          </div>
                          <span className={`badge ${riskBadgeClass}`} style={{ fontSize: '0.65rem' }}>
                            {item.risk_level} Risk · ROI {item.roi_percent}%
                          </span>
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.72rem', color: '#dc2626', fontWeight: 600 }}>
                          Profit estimate not available - no verified price/cost data
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Provenance tags */}
                  {isProfitAvailable && (
                    <div style={{ display: 'flex', gap: '0.375rem', fontSize: '0.65rem', color: '#64748b', marginTop: '0.375rem', flexWrap: 'wrap' }}>
                      <span style={{ background: '#f1f5f9', padding: '0.1rem 0.375rem', borderRadius: '0.25rem' }}>
                        price: {item.price_source}
                      </span>
                      <span style={{ background: '#f1f5f9', padding: '0.1rem 0.375rem', borderRadius: '0.25rem' }}>
                        cost: {item.cost_source} ({item.cost_reference_year})
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : null}
      </div>

      {/* ══════════════════════════════════════════════════════════
          SECONDARY VIEW — General Suggestion (Limited 22-Crop Model)
      ══════════════════════════════════════════════════════════ */}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            SECONDARY CLIMATE MATCHING
          </span>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#334155' }}>
            🌿 {t('General suggestion (limited 22-crop model)', 'सर्वसाधारण सूचना (मर्यादित २२-पीक मॉडेल)')}
          </h3>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#64748b' }}>
            Random Forest classifier based on N-P-K-pH and seasonal climate averages.
          </p>
        </div>

        {/* ── known_limitations ── */}
        {known_limitations && (
          <div style={{ marginBottom: '0.75rem' }}>
            <WarningBanner
              title={t('Model Vocabulary Limitation', 'मॉडेल शब्दसंग्रह मर्यादा')}
              body={known_limitations}
            />
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {recommendations.map((rec) => {
            const cropKey = rec.crop_canonical_name
            const emoji = CROP_EMOJI[cropKey] ?? CROP_EMOJI[rec.crop_raw_name] ?? '🌱'
            const displayName = lang === 'mr' && rec.crop_marathi_name
              ? rec.crop_marathi_name
              : cropKey.charAt(0).toUpperCase() + cropKey.slice(1)

            return (
              <div
                key={rec.rank}
                style={{
                  background: 'white',
                  borderRadius: '0.5rem',
                  padding: '0.75rem',
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer'
                }}
                onClick={() => onSelect(rec, params)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.25rem' }}>{emoji}</span>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#334155' }}>
                      #{rec.rank} {displayName}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16a34a' }}>
                    {rec.confidence_percent.toFixed(0)}% match
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Explanation text (en/mr) ── */}
      {(lang === 'en' ? explanation_english : explanation_marathi) && (
        <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '1rem 0 0', lineHeight: 1.5 }}>
          {lang === 'en' ? explanation_english : explanation_marathi}
        </p>
      )}
    </div>
  )
}
