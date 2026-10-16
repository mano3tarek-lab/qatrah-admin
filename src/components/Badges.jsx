/* cspell:disable */
import { Icon, RED } from './Layout'

/* ---------- حالات الحساب (مشتركة بين صفحة المستخدمين وصفحة التفاصيل) ---------- */
export const STATUS = {
  review: { label: 'مراجعة AI', bg: '#FFF7ED', border: '#FFEDD4', color: '#CA3500', icon: 'warn' },
  verified: { label: 'موثق', bg: '#F0FDF4', border: '#DCFCE7', color: '#008236', icon: 'check' },
  active: { label: 'نشط', bg: '#EFF6FF', border: '#DBEAFE', color: '#1447E6', icon: null },
  banned: { label: 'محظور', bg: '#FEF2F2', border: '#FFC9C9', color: '#9F0712', icon: null },
}

export function WarnIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.8l10 17.7H2z"
        fill="#FDC700"
        stroke="#F0B100"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect x="11" y="9" width="2" height="6" rx="1" fill="#733E0A" />
      <circle cx="12" cy="17.4" r="1.2" fill="#733E0A" />
    </svg>
  )
}

export function StatusBadge({ status }) {
  const s = STATUS[status]
  if (!s) return null
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap"
      style={{
        padding: '7px 12px',
        borderRadius: 999,
        fontSize: 13,
        fontWeight: 600,
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
      }}
    >
      {s.icon === 'warn' && <WarnIcon />}
      {s.icon === 'check' && <Icon name="check" size={14} strokeWidth={2.4} />}
      <span>{s.label}</span>
    </span>
  )
}

// size: 'md' (جدول المستخدمين + الهيدر) أو 'sm' (جداول صغيرة)
export function BloodBadge({ type, size = 'md' }) {
  const dim = size === 'sm' ? { width: 32, height: 26 } : { width: 38, height: 34 }
  return (
    <span
      dir="ltr"
      className="inline-flex items-center justify-center"
      style={{
        ...dim,
        borderRadius: 8,
        background: '#FEF2F2',
        border: '1px solid #FFE2E2',
        color: RED,
        fontSize: 12,
        fontWeight: 700,
      }}
    >
      {type}
    </span>
  )
}

// لون مؤشر الخطر حسب القيمة (بيستخدموه جدول المستخدمين وصفحة التفاصيل)
export function riskTone(v) {
  if (v >= 70) return { bar: '#EA580C', text: '#F54900' }
  if (v >= 30) return { bar: '#D97706', text: '#D08700' }
  return { bar: '#00A63E', text: '#00A63E' }
}