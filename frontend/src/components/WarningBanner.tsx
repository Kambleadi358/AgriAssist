import { AlertTriangleIcon } from './Icons'

interface Props {
  title: string
  body: string | string[]
  type?: 'warning' | 'purple' | 'blue' | 'slate'
  role?: string
}

export default function WarningBanner({ title, body, type = 'warning', role = 'alert' }: Props) {
  const lines = Array.isArray(body) ? body : [body]
  const borderClass = type === 'purple' ? 'border-purple-300 bg-purple-50 text-purple-900' :
                      type === 'blue' ? 'border-blue-300 bg-blue-50 text-blue-900' :
                      type === 'slate' ? 'border-slate-300 bg-slate-50 text-slate-800' :
                      'warning-banner'

  return (
    <div className={`warning-banner ${borderClass}`} role={role} aria-live="polite">
      <span className="warning-banner-icon" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center' }}>
        <AlertTriangleIcon size={18} />
      </span>
      <div>
        <div className="warning-banner-title">{title}</div>
        {lines.map((l, i) => (
          <p key={i} className="warning-banner-body">{l}</p>
        ))}
      </div>
    </div>
  )
}
