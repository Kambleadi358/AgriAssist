import { SparklesIcon } from './Icons'
import { useLang } from '../i18n/LanguageContext'

interface Props {
  onFillDemo: () => void
  isDemoActive: boolean
}

export default function DemoValuesButton({ onFillDemo, isDemoActive }: Props) {
  const { t } = useLang()

  return (
    <div style={{ marginBottom: '1rem' }}>
      <button
        type="button"
        className="btn-secondary"
        onClick={onFillDemo}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          borderColor: isDemoActive ? '#a855f7' : '#cbd5e1',
          background: isDemoActive ? '#faf5ff' : 'white',
          color: isDemoActive ? '#6b21a8' : '#334155',
          fontWeight: 600,
          fontSize: '0.8125rem',
          padding: '0.5rem 1rem'
        }}
      >
        <SparklesIcon size={16} color={isDemoActive ? '#a855f7' : '#64748b'} />
        {isDemoActive ? t('Demo Soil Values Active', 'प्रात्यक्षिक मूल्ये ॲक्टिव्ह') : t('Fill Demo Values', 'प्रात्यक्षिक मूल्ये भरा')}
      </button>
      {isDemoActive && (
        <span style={{ marginLeft: '0.75rem', fontSize: '0.75rem', color: '#7e22ce', fontWeight: 600 }}>
          {t('Provenance: demo_example (Illustrative Example)', 'उगम: प्रात्यक्षिक उदाहरण')}
        </span>
      )}
    </div>
  )
}
