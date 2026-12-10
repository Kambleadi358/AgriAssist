import { useState } from 'react'
import { LanguageProvider, useLang } from './i18n/LanguageContext'
import HomePage from './pages/HomePage'
import WizardForm from './pages/WizardForm'
import RootAnalysisPage from './pages/RootAnalysisPage'
import logo from './assets/logo.png'
import './index.css'

function AppShell() {
  const { lang, toggle, t } = useLang()
  const [currentView, setCurrentView] = useState<'home' | 'dss' | 'root_analysis'>('home')

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* ── Global header ── */}
      <header
        className="no-print"
        style={{
          background: 'white',
          borderBottom: '1px solid #e2e8f0',
          padding: '0.875rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 100,
          boxShadow: '0 1px 4px rgba(0,0,0,.05)',
        }}
      >
        <div 
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
          onClick={() => setCurrentView('home')}
          title="Return to Home Page"
        >
          <img src={logo} alt="AgriAssist-XAI Logo" style={{ height: '36px', objectFit: 'contain' }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.125rem', color: '#14532d', lineHeight: 1.2 }}>
              AgriAssist-XAI
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 500 }}>
              Explainable AI Decision Support System for Farmers
            </div>
          </div>
          <span style={{
            fontSize: '0.6875rem',
            background: '#dcfce7',
            color: '#166534',
            fontWeight: 700,
            padding: '0.2rem 0.6rem',
            borderRadius: '9999px',
            marginLeft: '0.5rem',
            border: '1px solid #86efac'
          }}>
            FINAL REDESIGN v2
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            onClick={() => setCurrentView('home')}
            style={{
              background: currentView === 'home' ? '#f0fdf4' : 'white',
              color: currentView === 'home' ? '#166534' : '#475569',
              border: '1px solid',
              borderColor: currentView === 'home' ? '#166534' : '#cbd5e1',
              padding: '0.4rem 0.75rem',
              borderRadius: '0.5rem',
              fontWeight: 700,
              fontSize: '0.8125rem',
              cursor: 'pointer'
            }}
          >
            🏠 {t('Home', 'मुख्य पृष्ठ')}
          </button>

          <button
            onClick={() => setCurrentView('dss')}
            style={{
              background: currentView === 'dss' ? '#166534' : 'white',
              color: currentView === 'dss' ? 'white' : '#475569',
              border: '1px solid',
              borderColor: currentView === 'dss' ? '#166534' : '#cbd5e1',
              padding: '0.4rem 0.75rem',
              borderRadius: '0.5rem',
              fontWeight: 700,
              fontSize: '0.8125rem',
              cursor: 'pointer'
            }}
          >
            🌾 {t('Advisory DSS', 'सल्लागार DSS')}
          </button>

          <button
            onClick={() => setCurrentView('root_analysis')}
            style={{
              background: currentView === 'root_analysis' ? '#0284c7' : 'white',
              color: currentView === 'root_analysis' ? 'white' : '#475569',
              border: '1px solid',
              borderColor: currentView === 'root_analysis' ? '#0284c7' : '#cbd5e1',
              padding: '0.4rem 0.75rem',
              borderRadius: '0.5rem',
              fontWeight: 700,
              fontSize: '0.8125rem',
              cursor: 'pointer'
            }}
          >
            🌱 {t('Plant Vigor', 'वनस्पती विगोर')}
          </button>

          <div className="lang-toggle" role="group" aria-label="Language selector">
            <button className={lang === 'en' ? 'active' : ''} onClick={() => lang !== 'en' && toggle()}>EN</button>
            <button className={lang === 'mr' ? 'active' : ''} onClick={() => lang !== 'mr' && toggle()}>मराठी</button>
          </div>
        </div>
      </header>

      {/* ── Main content ── */}
      <main style={{ padding: '1.5rem 1rem 4rem' }}>
        {currentView === 'home' && (
          <HomePage
            onStartDSS={() => setCurrentView('dss')}
            onStartRootAnalysis={() => setCurrentView('root_analysis')}
          />
        )}
        {currentView === 'dss' && (
          <WizardForm onGoHome={() => setCurrentView('home')} />
        )}
        {currentView === 'root_analysis' && (
          <RootAnalysisPage
            onGoHome={() => setCurrentView('home')}
            onStartDSS={() => setCurrentView('dss')}
          />
        )}
      </main>

      {/* ── Footer ── */}
      <footer
        className="no-print"
        style={{
          textAlign: 'center',
          fontSize: '0.75rem',
          color: '#94a3b8',
          padding: '1.5rem',
          borderTop: '1px solid #f1f5f9',
          background: 'white'
        }}
      >
        AgriAssist-XAI · Capstone EDI-5 · Explainable AI Decision Support System · All predictions carry confidence grades and provenance citations
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <AppShell />
    </LanguageProvider>
  )
}
