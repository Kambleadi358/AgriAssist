import React from 'react'
import { useLang } from '../i18n/LanguageContext'
import {
  LocationIcon, SoilIcon, SproutIcon, YieldIcon,
  FertilizerIcon, TrendingUpIcon, DollarIcon, ShieldAlertIcon, FileTextIcon, CheckIcon
} from './Icons'

export type WizardStepId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

interface StepDef {
  id: WizardStepId
  label_en: string
  label_mr: string
  Icon: React.FC<{ size?: number; color?: string }>
}

export const WIZARD_STEPS: StepDef[] = [
  { id: 1, label_en: 'Location', label_mr: 'स्थान', Icon: LocationIcon },
  { id: 2, label_en: 'Soil', label_mr: 'माती', Icon: SoilIcon },
  { id: 3, label_en: 'Crops', label_mr: 'पिके', Icon: SproutIcon },
  { id: 4, label_en: 'Yield', label_mr: 'उत्पादन', Icon: YieldIcon },
  { id: 5, label_en: 'Fertilizer', label_mr: 'खते', Icon: FertilizerIcon },
  { id: 6, label_en: 'Market', label_mr: 'बाजारभाव', Icon: TrendingUpIcon },
  { id: 7, label_en: 'Profitability', label_mr: 'नफा', Icon: DollarIcon },
  { id: 8, label_en: 'Risk & What-If', label_mr: 'जोखीम', Icon: ShieldAlertIcon },
  { id: 9, label_en: 'Decision Summary', label_mr: 'निर्णय सारांश', Icon: FileTextIcon }
]

interface Props {
  currentStep: WizardStepId
  onSelectStep: (step: WizardStepId) => void
  completedSteps: Set<WizardStepId>
}

export default function WizardStepBar({ currentStep, onSelectStep, completedSteps }: Props) {
  const { t } = useLang()

  return (
    <div style={{ marginBottom: '1.5rem', background: 'white', padding: '1rem', borderRadius: '1rem', border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,.04)' }}>
      {/* Horizontal step timeline */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', overflowX: 'auto', paddingBottom: '0.5rem' }}>
        {WIZARD_STEPS.map((s, idx) => {
          const active = currentStep === s.id
          const completed = completedSteps.has(s.id)
          const StepIcon = s.Icon

          return (
            <React.Fragment key={s.id}>
              <button
                onClick={() => onSelectStep(s.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  minWidth: '60px',
                  padding: '0.25rem',
                  opacity: active || completed ? 1 : 0.6,
                  transition: 'transform 0.15s, opacity 0.15s'
                }}
              >
                <div style={{
                  width: '2.25rem',
                  height: '2.25rem',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: active ? '#15803d' : completed ? '#dcfce7' : '#f1f5f9',
                  color: active ? 'white' : completed ? '#166534' : '#64748b',
                  border: active ? '2px solid #166534' : completed ? '1.5px solid #86efac' : '1.5px solid #cbd5e1',
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  boxShadow: active ? '0 0 0 3px rgba(22,163,74,0.2)' : 'none'
                }}>
                  {completed && !active ? <CheckIcon size={14} /> : <StepIcon size={14} color="currentColor" />}
                </div>
                <span style={{
                  fontSize: '0.625rem',
                  fontWeight: active ? 700 : 500,
                  color: active ? '#15803d' : '#475569',
                  marginTop: '0.35rem',
                  textAlign: 'center',
                  whiteSpace: 'nowrap'
                }}>
                  {s.id}. {t(s.label_en, s.label_mr)}
                </span>
              </button>
              {idx < WIZARD_STEPS.length - 1 && (
                <div style={{
                  flex: 1,
                  height: '2px',
                  background: completedSteps.has(WIZARD_STEPS[idx+1].id) ? '#22c55e' : '#e2e8f0',
                  margin: '0 0.25rem 1rem 0.25rem',
                  minWidth: '12px'
                }} />
              )}
            </React.Fragment>
          )
        })}
      </div>

      {/* Progress header label */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '0.625rem', marginTop: '0.25rem' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#166534' }}>
          {t(`Step ${currentStep} of 9: ${WIZARD_STEPS[currentStep-1].label_en}`, `पायरी ${currentStep} पैकी ९: ${WIZARD_STEPS[currentStep-1].label_mr}`)}
        </span>
        <span style={{ fontSize: '0.6875rem', color: '#64748b', background: '#f8fafc', padding: '0.15rem 0.5rem', borderRadius: '9999px', border: '1px solid #e2e8f0' }}>
          {t(`${completedSteps.size} of 9 completed`, `${completedSteps.size} पैकी ९ पूर्ण`)}
        </span>
      </div>
    </div>
  )
}
