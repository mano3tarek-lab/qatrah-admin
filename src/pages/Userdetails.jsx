/* cspell:disable */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Layout, { Icon, RED, DARK } from '../components/Layout'
import { BloodBadge, StatusBadge, riskTone } from '../components/Badges'
import ConfirmDialog from '../components/Confirmdialog'
import Toast from '../components/Toast'

const GREEN = '#00A63E'
const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://api.qatrah.me')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

async function userRequest(path, method = 'GET') {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'ngrok-skip-browser-warning': 'true',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.message || 'تعذر تنفيذ طلب المستخدم')
  return result?.data ?? result
}

const FILE_ORIGIN = API_URL.replace(/\/api$/, '')
const fileUrl = (v) => {
  if (!v || typeof v !== 'string') return null
  return /^(https?:|data:|blob:)/i.test(v) ? v : `${FILE_ORIGIN}/${v.replace(/^\/+/, '')}`
}
const toNum = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n) : 0
}
const BANNED = ['banned', 'auto_banned', 'blocked']
const REVIEW = ['under_review', 'pending_review', 'flagged', 'needs_review', 'review']

// اسم صاحب التقييم: بيدوّر في الكائنات المتداخلة (reviewer/rater/user...) أو الحقول اللي بتنتهي بـ name
const AUTHOR_KEYS = [
  'author', 'reviewer', 'rater', 'from_user', 'fromUser', 'user', 'evaluator',
  'giver', 'sender', 'rated_by', 'reviewer_user', 'donor', 'requester', 'created_by',
]
function pickAuthor(r) {
  for (const k of AUTHOR_KEYS) {
    const v = r[k]
    if (v && typeof v === 'object' && typeof v.name === 'string' && v.name.trim()) return v.name
    if (typeof v === 'string' && v.trim()) return v
  }
  for (const k of Object.keys(r)) {
    if (/(^|_)name$/i.test(k) && typeof r[k] === 'string' && r[k].trim()) return r[k]
  }
  for (const v of Object.values(r)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.name === 'string' && v.name.trim()) return v.name
  }
  return null
}

function mapReview(r, i) {
  const author = pickAuthor(r)
  if (!author) console.warn('[Qatrah] مش لاقي اسم صاحب التقييم في:', r)
  return {
    id: r.id ?? i,
    author: author ?? '—',
    date: String(r.date ?? r.created_at ?? '—').slice(0, 10),
    rating: Number(r.rating ?? r.score ?? r.stars ?? r.rate ?? r.value ?? 0),
    comment: r.comment ?? r.review ?? r.content ?? r.feedback ?? r.text ?? r.body ?? r.message ?? '',
  }
}

// الرد الحقيقي: { user_info, id_documents, ai_monitoring, quick_stats, ratings_and_comments, no_show_records }
function normalizeUserDetails(payload) {
  const user = payload?.user_info ?? payload?.user ?? payload ?? {}
  const docs = payload?.id_documents ?? {}
  const ai = payload?.ai_monitoring ?? {}
  const stats = payload?.quick_stats ?? {}
  const name = user.name ?? user.full_name
  if (!name) {
    console.warn('[Qatrah] رد تفاصيل المستخدم غير متوقع:', payload)
    throw new Error('استجابة تفاصيل المستخدم لا تحتوي على الاسم')
  }
  const raw = String(user.status ?? '').toLowerCase()
  const acc = String(user.account_status ?? '').toLowerCase()
  const status = BANNED.includes(raw) || BANNED.includes(acc)
    ? 'banned'
    : REVIEW.includes(raw) || REVIEW.includes(acc) || ai.is_flagged === true || ai.is_flagged === 1
      ? 'review'
      : acc === 'verified' || user.id_verification_status === 'verified'
        ? 'verified'
        : 'active'
  const reviews = payload?.ratings_and_comments ?? []
  const noShows = payload?.no_show_records ?? []
  const warnings = ai.ai_reasons ?? []
  const blood = user.blood_group ?? user.blood_type ?? '—'
  return {
    id: user.id,
    name,
    email: user.email ?? '—',
    phone: user.phone ?? '—',
    city: user.city ?? user.address ?? '—',
    joinedAt: String(user.joined_at ?? user.created_at ?? '—').slice(0, 10),
    nationalId: String(user.national_id ?? docs.national_id ?? ''),
    bloodType: String(typeof blood === 'object' && blood ? blood.name ?? '—' : blood),
    risk: toNum(ai.risk_score ?? user.risk_score),
    trust: toNum(ai.trust_score ?? user.trust_score),
    status,
    avatarColor: { review: '#FF6900', verified: '#00A63E', active: '#2B7FFF', banned: '#82181A' }[status] ?? '#2B7FFF',
    stats: {
      donations: toNum(stats.total_donations),
      noShows: toNum(stats.total_no_shows ?? noShows.length),
    },
    ai: {
      warnings: (Array.isArray(warnings) ? warnings : [warnings]).map((w) => (typeof w === 'string' ? w : w?.reason ?? w?.message ?? JSON.stringify(w))),
      recommendation: ai.ai_report ?? ai.recommendation ?? null,
    },
    kyc: {
      front: fileUrl(docs.front_image ?? docs.front),
      back: fileUrl(docs.back_image ?? docs.back),
    },
    reviews: Array.isArray(reviews) ? reviews.map(mapReview) : [],
    noShows: Array.isArray(noShows) ? noShows.map((n, i) => ({
      id: n.id ?? n.request_id ?? i,
      date: String(n.date ?? n.created_at ?? '—').slice(0, 10),
      hospital: n.hospital ?? n.hospital_name ?? n.request?.hospital_name ?? '—',
      bloodType: String(n.bloodType ?? n.blood_type ?? n.blood_group?.name ?? n.blood_group ?? n.request?.blood_group ?? '—'),
      patient: n.patient ?? n.patient_name ?? n.request?.patient_name ?? '—',
    })) : [],
  }
}

async function getUserDetails(id) {
  return normalizeUserDetails(await userRequest(`/admin/users/${encodeURIComponent(id)}`))
}

async function userAction(id, action, status) {
  await userRequest(`/admin/users/${encodeURIComponent(id)}/${action}`, 'POST')
  return { status }
}

const banUser = (id) => userAction(id, 'ban', 'banned')
const unbanUser = (id) => userAction(id, 'unban', 'active')
const dismissFlag = (id) => userAction(id, 'dismiss-flag', 'active')

const TABS = [
  { key: 'community', label: 'المراجعات المجتمعية' },
  { key: 'kyc', label: 'وثائق KYC' },
  { key: 'ai', label: 'تحليل AI والبيانات' },
]

/* ---------- عناصر صغيرة ---------- */
function Stars({ value }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value} من 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2.8l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.7 6.1 20.8l1.2-6.5L2.5 9.7l6.6-.9z"
            fill={i <= value ? '#FBBF24' : 'none'}
            stroke={i <= value ? '#FBBF24' : '#D1D5DC'}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  )
}

function Card({ children, className = '' }) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm ${className}`}
    >
      {children}
    </section>
  )
}

function CardHeader({ title, aside }) {
  return (
    <div className="flex items-center justify-between px-6 py-[20px]">
      <div className="text-base font-bold" style={{ color: '#101828', fontSize: 16, fontWeight: 700   }}>
        {title}
      </div>
      {aside}
    </div>
  )
}

function Empty({ children }) {
  return (
    <div className="border-t border-gray-100 px-6 py-10 text-center text-[15px] text-slate-400">
      {children}
    </div>
  )
}

// إعدادات نافذة التأكيد حسب نوع العملية
function dialogProps(kind, user) {
  if (kind === 'ban') {
    return {
      icon: 'ban',
      color: RED,
      soft: '#FFE2E2',
      title: 'حظر المستخدم',
      text: `هل أنت متأكد من حظر "${user.name}"؟ لن يتمكن من الوصول للمنصة بعد الآن.`,
      confirmLabel: 'تأكيد الحظر',
    }
  }
  if (kind === 'unban') {
    return {
      icon: 'check',
      color: GREEN,
      soft: '#DCFCE7',
      title: 'فك حظر المستخدم',
      text: `هل تؤكد فك حظر "${user.name}" وإعادة تفعيل حسابه؟`,
      confirmLabel: 'فك الحظر',
    }
  }
  return {
    icon: 'shield',
    color: GREEN,
    soft: '#DCFCE7',
    title: 'تبرئة المستخدم',
    text: `هل تؤكد تبرئة "${user.name}" وإزالة راية الذكاء الاصطناعي عنه؟`,
    confirmLabel: 'تبرئة وإزالة الراية',
  }
}

/* ---------- عرض الصورة بحجم كبير ---------- */
function Lightbox({ image, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="qt-overlay is-blur"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <img src={image.src} alt={image.label} className="qt-lightbox-img" role="dialog" aria-modal="true" />
    </div>
  )
}

/* ---------- كارت بيانات المستخدم ---------- */
function ProfileCard({ user, busy, onBan, onUnban, onDismiss }) {
  const meta = [
    <span key="email" dir="ltr">
      {user.email}
    </span>,
    <span key="phone" dir="ltr">
      {user.phone}
    </span>,
    <span key="city">{user.city}</span>,
    <span key="joined">
      انضم <span dir="ltr">{user.joinedAt}</span>
    </span>,
  ]

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-[17px] p-6">
        <div className="flex items-center gap-[17px]">
          <div
            className="flex shrink-0 items-center justify-center font-bold text-white"
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              fontSize: 28,
              background: user.avatarColor,
            }}
          >
            {user.name.trim()[0]}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-[12px]">
              <div className="text-2xl font-bold" style={{ color: '#101828' }}>
                {user.name}
              </div>
              <StatusBadge status={user.status} />
              <BloodBadge type={user.bloodType} />
            </div>
            <div
              className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[17px]"
              style={{ color: '#99A1AF' }}
            >
              {meta.map((item, i) => (
                <span key={i} className="flex items-center gap-2.5">
                  {i > 0 && <span style={{ fontSize: 10 }}>●</span>}
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-[12px]">
          {user.status === 'review' && (
            <button
              type="button"
              disabled={busy}
              onClick={onDismiss}
              className="qt-act inline-flex items-center gap-2"
              style={{ background: GREEN }}
            >
              <Icon name="check" size={16} strokeWidth={2.2} />
              <span>تبرئة وإزالة الراية</span>
            </button>
          )}
          {user.status === 'banned' ? (
            <button
              type="button"
              disabled={busy}
              onClick={onUnban}
              className="qt-act inline-flex items-center gap-2"
              style={{ background: GREEN }}
            >
              <Icon name="check" size={16} strokeWidth={2.2} />
              <span>فك الحظر</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onBan}
              className="qt-act inline-flex items-center gap-2"
              style={{ background: RED }}
            >
              <Icon name="ban" size={16} />
              <span>حظر المستخدم</span>
            </button>
          )}
        </div>
      </div>
    </Card>
  )
}

/* ---------- التابات ---------- */
function Tabs({ value, onChange }) {
  return (
    <div
      role="tablist"
      className="qt-tabs inline-flex items-center gap-1 self-start rounded-xl border border-gray-100 bg-white p-1 shadow-sm"
    >
      {TABS.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={`qt-tab ${value === t.key ? 'is-active' : ''}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

function CommunityReviews({ reviews }) {
  return (
    <Card>
      <CardHeader title="تقييمات المجتمع" />
      {reviews.length === 0 ? (
        <Empty>لا توجد تقييمات لهذا المستخدم</Empty>
      ) : (
        reviews.map((r) => (
          <div key={r.id} className="border-t border-gray-100 px-6 py-[20px]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                  style={{ width: 34, height: 34, background: '#F3F4F6', color: '#364153' }}
                >
                  {r.author.trim()[0]}
                </div>
                <span className="text-sm font-semibold" style={{ color: '#101828' }}>
                  {r.author}
                </span>
                <span dir="ltr" className="text-xs" style={{ color: '#99A1AF' }}>
                  {r.date}
                </span>
              </div>
              <Stars value={r.rating} />
            </div>
            <p className="mb-0 mt-[12px] mr-11 text-sm" style={{ color: '#6A7282' }}>
              {r.comment}
            </p>
          </div>
        ))
      )}
    </Card>
  )
}

const NOSHOW_COLUMNS = [
  { label: 'التاريخ', width: '25%' },
  { label: 'المستشفى', width: '27%' },
  { label: 'فصيلة الدم', width: '26%' },
  { label: 'المريض', width: '22%' },
]

function NoShows({ items }) {
  return (
    <Card>
      <CardHeader
        title="سجل التخاذل (عدم الحضور)"
        aside={
          <span
            className="whitespace-nowrap text-xs"
            style={{
              padding: '4px 12px',
              borderRadius: 999,
              background: '#FFF7ED',
              border: '1px solid #FFE4C4',
              color: '#F54900',
              fontWeight: 500,
            }}
          >
            {items.length} حالة مسجلة
          </span>
        }
      />
      {items.length === 0 ? (
        <Empty>لا توجد حالات تخاذل مسجلة</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="qt-noshow-table">
            <colgroup>
              {NOSHOW_COLUMNS.map((c, i) => (
                <col key={i} style={{ width: c.width }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {NOSHOW_COLUMNS.map((c, i) => (
                  <th key={i} scope="col">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((n) => (
                <tr key={n.id}>
                  <td>
                    <span dir="ltr" style={{ color: '#6A7282', fontSize: 14 }}>
                      {n.date}
                    </span>
                  </td>
                  <td style={{ color: '#101828', fontSize: 14 }}>{n.hospital}</td>
                  <td>
                    <BloodBadge type={n.bloodType} size="sm" />
                  </td>
                  <td style={{ color: '#6A7282', fontSize: 14 }}>{n.patient}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function useSecureImage(src) {
  const [state, setState] = useState({ url: null, loading: !!src, error: '' })
  useEffect(() => {
    if (!src) {
      setState({ url: null, loading: false, error: '' })
      return undefined
    }
    let alive = true
    let objectUrl = null
    setState({ url: null, loading: true, error: '' })
    const token = localStorage.getItem('token') || sessionStorage.getItem('token')
    const safe = src.replace(/^http:\/\/(?!localhost|127\.0\.0\.1)/i, 'https://')
    fetch(safe, {
      headers: {
        Accept: 'image/*',
        'ngrok-skip-browser-warning': 'true',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
      .then(async (res) => {
        const type = res.headers.get('content-type') || ''
        if (!res.ok || !type.startsWith('image/')) {
          const body = await res.json().catch(() => null)
          console.warn('[Qatrah] تعذر تحميل صورة الهوية:', safe, res.status, type, body)
          const err = new Error(body?.message || `تعذر تحميل الصورة (${res.status})`)
          err.fromServer = true
          throw err
        }
        return res.blob()
      })
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob)
        if (alive) setState({ url: objectUrl, loading: false, error: '' })
      })
      .catch((e) => {
        if (!alive) return
        if (e.fromServer) {
          setState({ url: null, loading: false, error: e.message })
        } else {
          // فشل شبكة/CORS: نجرّب الرابط مباشرة
          console.warn('[Qatrah] fetch للصورة فشل، هجرّب الرابط مباشرة:', safe)
          setState({ url: safe, loading: false, error: '' })
        }
      })
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [src])
  return [state, (error) => setState((s) => ({ ...s, url: error ? null : s.url, error: error || '' }))]
}

// صورة بطاقة واحدة (الرابط بييجي من الـ API). الضغط عليها بيفتحها بحجم كبير
function IdImage({ label, src, onOpen }) {
  const [{ url, loading, error }, setError] = useSecureImage(src)
  return (
    <div className="min-w-0">
      <div className="mb-[12px] flex items-center gap-2 text-sm" style={{ color: '#364153' }}>
        <Icon name="shield" size={18} />
        <span>{label}</span>
      </div>
      {url ? (
        <button
          type="button"
          className="qt-id-link"
          onClick={() => onOpen({ src: url, label })}
          aria-label={`عرض ${label} بحجم كبير`}
        >
          <img src={url} alt={label} className="qt-id-img" onError={() => setError('تعذر تحميل الصورة')} />
        </button>
      ) : (
        <div
          className="qt-id-img flex items-center justify-center text-sm text-slate-400"
          style={{ background: '#F9FAFB', border: '1px dashed #E5E7EB' }}
        >
          {loading ? 'جاري تحميل الصورة...' : error ? error : 'لم يتم رفع الصورة'}
        </div>
      )}
    </div>
  )
}

function KycDocs({ user, onOpen }) {
  return (
    <Card>
      <div className="px-6 pt-[24px] pb-[24px]">
        <div className="mb-[20px] text-base font-bold" style={{ color: '#101828' }}>
          وثائق التحقق من الهوية (KYC)
        </div>

        <div className="qt-id-grid">
          <IdImage label="وجه البطاقة الأمامي" src={user.kyc?.front} onOpen={onOpen} />
          <IdImage label="وجه البطاقة الخلفي" src={user.kyc?.back} onOpen={onOpen} />
        </div>

        <div
          className="mt-[24px] text-[18px]"
          style={{
            padding: '14px 16px',
            borderRadius: 12,
            background: '#EFF6FF',
            border: '1px solid #DBEAFE',
            color: '#1447E6',
            fontSize: 14
          }}
        >
          <b>تعليمات:</b> تحقق من مطابقة الاسم والرقم القومي مع البيانات المدخلة في النظام. الرقم القومي المسجّل:{' '}
          <b dir="ltr" className="qt-mono-id">
            {user.nationalId}
          </b>
        </div>
      </div>
    </Card>
  )
}

/* ---------- تحليل AI والبيانات ---------- */
const RISK_BADGE = {
  high: { label: 'مرتفع', bg: '#FFF7ED', border: '#FFD6A8', color: '#F54900' },
  mid: { label: 'متوسط', bg: '#FFFBEB', border: '#FEE685', color: '#D08700' },
  low: { label: 'منخفض', bg: '#F0FDF4', border: '#B9F8CF', color: '#00A63E' },
}
const riskLevel = (v) => (v >= 70 ? 'high' : v >= 30 ? 'mid' : 'low')

function Ring({ value, size, stroke, color }) {
  const v = Math.min(100, Math.max(0, value))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ transform: 'rotate(-90deg)' }}
        aria-hidden="true"
      >
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E5E7EB" strokeWidth={stroke} />
        {v > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${(c * v) / 100} ${c}`}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" dir="ltr">
        <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1, color }}>{value}</div>
        <div style={{ fontSize: 11, color: '#99A1AF', marginTop: 4 }}>/ 100</div>
      </div>
    </div>
  )
}

function ScoreCard({ user }) {
  const tone = riskTone(user.risk)
  const badge = RISK_BADGE[riskLevel(user.risk)]
  return (
    <Card>
      <div className="px-[20px] pt-[20px] pb-[24px]">
        <div className="text-center text-sm font-bold" style={{ color: '#101828' }}>
          مؤشرات التقييم
        </div>

        <div className="mt-[14px] flex flex-col items-center">
          <Ring value={user.risk} size={122} stroke={8} color={tone.bar} />
          <div className="mt-[6px] text-xs" style={{ color: '#99A1AF' }}>
            مؤشر الخطورة
          </div>
          <span
            className="mt-[6px] text-xs font-semibold"
            style={{
              padding: '2px 12px',
              borderRadius: 999,
              background: badge.bg,
              border: `1px solid ${badge.border}`,
              color: badge.color,
            }}
          >
            {badge.label}
          </span>
        </div>

        <div className="my-[18px] border-t border-gray-100" />

        <div className="flex flex-col items-center">
          <Ring value={user.trust} size={102} stroke={7} color="#00A63E" />
          <div className="mt-[8px] text-xs" style={{ color: '#99A1AF' }}>
            نقاط الثقة
          </div>
        </div>
      </div>
    </Card>
  )
}

function QuickStats({ user }) {
  const stats = user.stats ?? {}
  const noShows = stats.noShows ?? 0
  const rows = [
    { label: 'مرات التبرع', value: stats.donations ?? 0, color: '#00A63E' },
    { label: 'حالات التخاذل', value: noShows, color: noShows > 0 ? '#F54900' : '#00A63E' },
    {
      label: 'الرقم القومي',
      value: <span dir="ltr">{`${user.nationalId.slice(0, 8)}****`}</span>,
      color: '#6A7282',
      mono: true,
    },
  ]
  return (
    <Card>
      <div className="px-[20px] pt-[16px] pb-[6px] text-sm font-bold" style={{ color: '#101828' }}>
        إحصائيات سريعة
      </div>
      {rows.map((r) => (
        <div
          key={r.label}
          className="flex items-center justify-between border-t border-gray-100 px-[20px] py-[11px] text-[18px]"
        >
          <span style={{ color: '#99A1AF' }}>{r.label}</span>
          <span className={r.mono ? 'qt-mono-id' : ''} style={{ color: r.color, fontWeight: r.mono ? 500 : 700 }}>
            {r.value}
          </span>
        </div>
      ))}
    </Card>
  )
}

function AiReport({ ai }) {
  const warnings = ai?.warnings ?? []
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-center gap-[12px] border-b border-gray-100 px-6 py-[16px]">
        <div
          className="flex shrink-0 items-center justify-center"
          style={{ width: 32, height: 32, borderRadius: 8, background: '#FFEDD4', color: '#F54900' }}
        >
          <Icon name="monitor" size={18} />
        </div>
        <div className="text-base font-bold" style={{ color: '#101828' }}>
          تقرير تحليل الذكاء الاصطناعي
        </div>
      </div>

      {warnings.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-[12px] py-16">
          <div
            className="flex items-center justify-center"
            style={{ width: 56, height: 56, borderRadius: 999, background: '#DCFCE7', color: '#00A63E' }}
          >
            <Icon name="shield" size={26} />
          </div>
          <div className="text-[18px]" style={{ color: '#99A1AF' }}>
            لا توجد تحذيرات — السجل نظيف
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-[12px] p-[20px]">
          {warnings.map((w, i) => (
            <div
              key={i}
              className="flex items-center gap-[12px] text-sm"
              style={{
                padding: '14px 16px',
                borderRadius: 12,
                background: '#FFF7ED',
                border: '1px solid #FFEDD4',
                color: '#9F2D00',
              }}
            >
              <span
                className="flex shrink-0 items-center justify-center text-xs font-bold"
                style={{ width: 28, height: 28, borderRadius: 999, background: '#FFEDD4', color: '#CA3500' }}
              >
                {i + 1}
              </span>
              <span>{w}</span>
            </div>
          ))}

          {ai?.recommendation && (
            <div
              className="mt-[4px] flex items-center gap-[12px] text-[18px]"
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                background: '#FEFCE8',
                border: '1px solid #FEF3C6',
                color: '#894B00',
              }}
            >
              <Icon name="alert" size={20} style={{ color: '#D08700', flexShrink: 0 }} />
              <span>
                <b>توصية AI:</b> {ai.recommendation}
              </span>
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

function AiTab({ user }) {
  return (
    <div className="qt-ai-grid">
      <div className="flex min-w-0 flex-col gap-[16px]">
        <ScoreCard user={user} />
        <QuickStats user={user} />
      </div>
      <div className="min-w-0">
        <AiReport ai={user.ai} />
      </div>
    </div>
  )
}

/* ---------- الصفحة ---------- */
export default function UserDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('community')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const [confirm, setConfirm] = useState(null) // 'ban' | 'unban' | 'dismiss' | null
  const [viewer, setViewer] = useState(null) // صورة KYC المفتوحة
  const [query, setQuery] = useState('')

  useEffect(() => {
    let alive = true
    setUser(null)
    setError('')
    getUserDetails(id)
      .then((d) => alive && setUser(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [id])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  // بينفذ الأكشن اللي اتأكد منه، ويحدّث الحالة، ويظهر رسالة
  const ACTIONS = {
    ban: [banUser, 'تم حظر المستخدم', 'banned'],
    unban: [unbanUser, 'تم فك حظر المستخدم', 'active'],
    dismiss: [dismissFlag, 'تمت التبرئة وإزالة الراية', 'active'],
  }
  const runConfirmed = async () => {
    const [action, message, status] = ACTIONS[confirm]
    setBusy(true)
    try {
      const res = await action(user.id)
      setUser((u) => ({ ...u, status: res?.status ?? status }))
      setToast({ text: message })
    } catch (e) {
      setToast({ text: e.message, error: true })
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  const goBack = () => navigate('/users')

  return (
    <Layout title={user?.name ?? 'تفاصيل المستخدم'} query={query} onQuery={setQuery}>
      <style>{`
        .qt-back {
          background: transparent;
          border: 0;
          padding: 0;
          color: #6A7282;
          font-size: 14px;
          cursor: pointer;
          transition: color .15s ease;
        }
        .qt-back:hover { color: #101828; }

        .qt-act {
          height: 40px;
          padding: 0 18px;
          border: 0;
          border-radius: 10px;
          color: #FFFFFF;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 4px 10px -2px rgba(16, 24, 40, .18);
          transition: filter .15s ease, transform .1s ease, opacity .15s ease;
        }
        .qt-act:hover:not(:disabled) { filter: brightness(.93); }
        .qt-act:active:not(:disabled) { transform: scale(0.96); }
        .qt-act:disabled { opacity: .6; cursor: default; }
        .qt-act:focus-visible { outline: 2px solid ${DARK}; outline-offset: 2px; }

        .qt-tab {
          height: 36px;
          padding: 0 18px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #6A7282;
          font-size: 13px;
          white-space: nowrap;
          cursor: pointer;
          transition: background-color .15s ease, color .15s ease;
        }
        .qt-tab:hover { color: #101828; }
        .qt-tab.is-active,
        .qt-tab.is-active:hover { background: ${DARK}; color: #FFFFFF; }
        .qt-tab:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }

        .qt-id-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 24px;
        }
        @media (max-width: 767px) { .qt-id-grid { grid-template-columns: 1fr; } }
        .qt-id-link {
          display: block;
          width: 100%;
          padding: 0;
          border: 0;
          background: none;
          border-radius: 12px;
          cursor: zoom-in;
        }
        .qt-id-link:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }
        .qt-id-img {
          display: block;
          width: 100%;
          aspect-ratio: 527 / 325;
          object-fit: cover;
          border-radius: 12px;
        }
        .qt-mono-id {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace;
          letter-spacing: .02em;
        }

        .qt-banned-pill {
          display: inline-flex;
          align-items: center;
          height: 40px;
          padding: 0 18px;
          border-radius: 10px;
          background: #FEF2F2;
          border: 1px solid #FFC9C9;
          color: #C10007;
          font-size: 14px;
        }

        .qt-ai-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
          gap: 20px;
          align-items: stretch;
        }
        @media (max-width: 991px) { .qt-ai-grid { grid-template-columns: 1fr; } }

        .qt-lightbox-img {
          max-width: 92vw;
          max-height: 88vh;
          object-fit: contain;
          border-radius: 8px;
        }

        .qt-noshow-table {
          width: 100%;
          min-width: 640px;
          table-layout: fixed;
          border-collapse: collapse;
        }
        .qt-noshow-table th {
          height: 40px;
          padding: 0 24px;
          text-align: start;
          font-size: 12px;
          font-weight: 600;
          color: #99A1AF;
          background: #F9FAFB;
        }
        .qt-noshow-table td {
          padding: 12px 24px;
          font-size: 14px;
          vertical-align: middle;
        }
        .qt-noshow-table tbody tr { border-top: 1px solid #F3F4F6; }
      `}</style>

      {error ? (
        <div className="py-20 text-center">
          <div className="mb-4 text-sm" style={{ color: RED, fontWeight: 500 }}>
            {error}
          </div>
          <button type="button" className="qt-back" onClick={goBack}>
            العودة لإدارة المستخدمين
          </button>
        </div>
      ) : !user ? (
        <div className="py-20 text-center text-sm text-slate-400">جاري التحميل...</div>
      ) : (
        <div className="flex flex-col gap-[20px]">
          {/* اتجاه الشمال زي التصميم: السهم قبل النص */}
          <div dir="ltr">
            <button type="button" className="qt-back inline-flex items-center gap-2" onClick={goBack}>
              <Icon name="chevron" size={16} />
              <span dir="rtl">العودة لإدارة المستخدمين</span>
            </button>
          </div>

          <ProfileCard
            user={user}
            busy={busy}
            onBan={() => setConfirm('ban')}
            onUnban={() => setConfirm('unban')}
            onDismiss={() => setConfirm('dismiss')}
          />

          <div className="flex flex-col gap-[20px]">
            <Tabs value={tab} onChange={setTab} />
            {tab === 'community' && (
              <>
                <CommunityReviews reviews={user.reviews} />
                <NoShows items={user.noShows} />
              </>
            )}
            {tab === 'kyc' && <KycDocs user={user} onOpen={setViewer} />}
            {tab === 'ai' && <AiTab user={user} />}
          </div>
        </div>
      )}

      {confirm && user && (
        <ConfirmDialog
          {...dialogProps(confirm, user)}
          busy={busy}
          onConfirm={runConfirmed}
          onClose={() => setConfirm(null)}
        />
      )}
      {viewer && <Lightbox image={viewer} onClose={() => setViewer(null)} />}

      <Toast toast={toast} />
    </Layout>
  )
}