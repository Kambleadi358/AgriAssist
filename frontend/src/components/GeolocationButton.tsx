import { useState } from 'react'
import { NavigationIcon, CheckIcon, AlertTriangleIcon, RefreshIcon } from './Icons'
import { findNearestDistrict } from '../utils/districtCoordinates'
import { useLang } from '../i18n/LanguageContext'

interface Props {
  onDistrictMatched: (district: string) => void
  currentDistrict: string
}

export default function GeolocationButton({ onDistrictMatched, currentDistrict }: Props) {
  const { t } = useLang()
  const [loading, setLoading] = useState<boolean>(false)
  const [matchedInfo, setMatchedInfo] = useState<{ district: string; distanceKm: number; lat: number; lng: number } | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState<boolean>(false)

  const handleGetLocation = () => {
    setErrorMsg(null)
    setMatchedInfo(null)
    setConfirmed(false)

    if (!navigator.geolocation) {
      setErrorMsg(t('Geolocation API is not supported by your browser.', 'आपल्या ब्राऊझरमध्ये जिओलोकेशन समर्थन नाही.'))
      return
    }

    setLoading(true)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLoading(false)
        const lat = position.coords.latitude
        const lng = position.coords.longitude
        const match = findNearestDistrict(lat, lng)
        setMatchedInfo({ district: match.district, distanceKm: match.distanceKm, lat, lng })
      },
      (error) => {
        setLoading(false)
        if (error.code === error.PERMISSION_DENIED) {
          setErrorMsg(t('Location permission was denied. Please select your district manually.', 'स्थान परवानगी नाकारली गेली. कृपया आपला जिल्हा व्यक्तिशः निवडा.'))
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setErrorMsg(t('Location position unavailable. Please select your district manually.', 'स्थान माहिती उपलब्ध नाही. कृपया जिल्हा व्यक्तिशः निवडा.'))
        } else {
          setErrorMsg(t('Location request timed out. Please select your district manually.', 'स्थान विनंती वेळ संपली. कृपया जिल्हा व्यक्तिशः निवडा.'))
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    )
  }

  const handleConfirmMatch = () => {
    if (matchedInfo) {
      onDistrictMatched(matchedInfo.district)
      setConfirmed(true)
    }
  }

  return (
    <div style={{ marginTop: '0.5rem', marginBottom: '1.25rem' }}>
      <button
        type="button"
        className="btn-secondary"
        onClick={handleGetLocation}
        disabled={loading}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', width: '100%', justifyContent: 'center' }}
      >
        <NavigationIcon size={16} color="#15803d" />
        {loading ? t('Detecting Current Location...', 'स्थान शोधत आहे...') : t('Use My Current Location', 'माझे सद्य स्थान वापरा')}
      </button>

      {/* Permission / Geolocation Error Banner */}
      {errorMsg && (
        <div style={{
          marginTop: '0.75rem',
          padding: '0.75rem 0.875rem',
          background: '#fef2f2',
          border: '1px solid #fca5a5',
          borderRadius: '0.625rem',
          fontSize: '0.8125rem',
          color: '#991b1b',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <AlertTriangleIcon size={16} color="#dc2626" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Matched District Box */}
      {matchedInfo && (
        <div style={{
          marginTop: '0.75rem',
          padding: '0.875rem 1rem',
          background: '#f0fdf4',
          border: '1.5px solid #86efac',
          borderRadius: '0.75rem'
        }}>
          <div style={{ fontSize: '0.8125rem', color: '#166534', fontWeight: 600, marginBottom: '0.25rem' }}>
            {t('Nearest District Matched:', 'जवळचा जिल्हा सापडला:')}
          </div>
          <div style={{ fontSize: '1.125rem', fontWeight: 800, color: '#14532d', marginBottom: '0.25rem' }}>
            {matchedInfo.district}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#15803d', marginBottom: '0.75rem' }}>
            {t(`GPS Lat: ${matchedInfo.lat.toFixed(4)}, Lng: ${matchedInfo.lng.toFixed(4)} (~${matchedInfo.distanceKm} km from centroid)`, `GPS लॅट: ${matchedInfo.lat.toFixed(4)}, एलएनजी: ${matchedInfo.lng.toFixed(4)} (~${matchedInfo.distanceKm} किमी)`)}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={handleConfirmMatch}
              disabled={confirmed && currentDistrict === matchedInfo.district}
              style={{ fontSize: '0.8125rem', padding: '0.4rem 1rem' }}
            >
              <CheckIcon size={14} />
              {confirmed && currentDistrict === matchedInfo.district
                ? t('Matched & Selected', 'निवडलेले आहे')
                : t('Confirm & Select District', 'नक्की करा व जिल्हा निवडा')}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleGetLocation}
              style={{ fontSize: '0.8125rem', padding: '0.4rem 0.75rem' }}
            >
              <RefreshIcon size={14} />
              {t('Retry', 'पुन्हा प्रयत्न करा')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
