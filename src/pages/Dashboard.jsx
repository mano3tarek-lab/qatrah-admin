/* cspell:disable */
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/logo-light.png'
import Layout, { Icon, RED, DARK } from '../components/Layout'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://api.qatrah.me')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

async function getApi(path) {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      Accept: 'application/json',
      'ngrok-skip-browser-warning': 'true',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.message || 'تعذر تحميل بيانات لوحة التحكم')
  return result?.data ?? result
}

function firstValue(source, keys) {
  return keys.map((key) => source?.[key]).find((value) => value !== undefined && value !== null)
}

function numberValue(source, keys, label) {
  const rawValue = firstValue(source, keys)
  const value = Number(rawValue)
  return rawValue !== undefined && rawValue !== null && Number.isFinite(value) ? value : 0
}

function getRecords(payload, label) {
  const data = payload?.data ?? payload
  const list = Array.isArray(data) ? data : data?.data ?? data?.alerts ?? data?.users ?? data?.items
  if (!Array.isArray(list)) {
    console.warn(`[Qatrah] رد ${label} غير متوقع:`, payload)
    throw new Error(`صيغة قائمة ${label} غير متوقعة من الخادم`)
  }
  return list
}

async function getDashboardData() {
  const [summary, alertsResponse] = await Promise.all([
    getApi('/admin/dashboard/stats'),
    getApi('/admin/dashboard/urgent-alerts'),
  ])
  // الرد الحقيقي: { summary: {...}, account_statuses: {...} }
  const stats = summary?.summary ?? summary?.stats ?? summary
  const cards = [
    { key: 'totalUsers', title: 'إجمالي المستخدمون', hint: 'اجمالي الحسابات المسجلة', tone: 'green', icon: 'users', fields: ['total_users', 'totalUsers', 'users_count', 'users_total', 'total_accounts'] },
    { key: 'activeEmergencies', title: 'الاستغاثات النشطة', hint: 'للمستخدمين النشطين حالياً', tone: 'red', icon: 'drop', fields: ['active_distress_calls', 'active_emergencies', 'active_blood_requests', 'active_requests', 'activeBloodRequests', 'activeEmergencies'] },
    { key: 'newReports', title: 'البلاغات الجديدة', hint: 'بلاغات تحتاج إلى مراجعة', tone: 'amber', icon: 'alert', fields: ['new_reports', 'pending_reports', 'pending_reports_count', 'newReports'] },
    { key: 'bannedAccounts', title: 'الحسابات المحظورة', hint: 'إجمالي الحسابات المحظورة', tone: 'maroon', icon: 'ban', fields: ['banned_accounts', 'banned_users', 'banned_count', 'bannedAccounts'] },
  ].map((card) => ({
    ...card,
    value: numberValue(stats, card.fields, card.title),
    trend: firstValue(stats, [`${card.key}_trend`, `${card.key}Trend`, 'trend']) ?? null,
  }))

  const alerts = getRecords(alertsResponse, 'التنبيهات').map((alert, index) => {
    const user = alert.user ?? alert.profile ?? {}
    const name = alert.name ?? alert.user_name ?? alert.full_name ?? user.name ?? user.full_name
      ?? user.username ?? `مستخدم ${index + 1}`
    const userId = alert.userId ?? alert.user_id ?? user.id ?? user.user_id ?? alert.id
    if (userId === undefined || userId === null) return null
    const risk = Number(alert.risk ?? alert.risk_score ?? alert.ai_risk_score ?? 0)
    return {
      ...alert,
      id: alert.id ?? userId,
      userId,
      name,
      initial: alert.initial ?? name.trim()[0] ?? '',
      description: alert.description ?? alert.reason ?? alert.flag_reason ?? '—',
      risk: Number.isFinite(risk) ? Math.round(risk) : 0,
    }
  }).filter(Boolean)

  const rawDistribution = summary?.account_statuses
    ?? summary?.distribution
    ?? summary?.user_status_breakdown
    ?? summary?.user_status_counts
    ?? summary?.account_status_counts
    ?? summary?.account_status_breakdown
    ?? summary?.status_breakdown
    ?? summary?.users_by_status
    ?? stats
  const distribution = [
    { key: 'verified', label: 'موثّقة وسليمة', fields: ['verified', 'verified_users', 'verified_count'], color: '#00A63E' },
    { key: 'active', label: 'نشطة', fields: ['active_users', 'active_accounts', 'active_count', 'active'], color: '#3B82F6' },
    { key: 'review', label: 'تحت المراجعة', fields: ['review', 'under_review', 'under_review_users', 'under_review_count', 'pending_review', 'flagged'], color: '#F97316' },
    { key: 'banned', label: 'محظورة', fields: ['banned', 'banned_users', 'banned_count'], color: '#7F1D1D' },
  ].map((category) => {
    const count = numberValue(rawDistribution, category.fields, `عدد الحسابات ${category.label}`)
    const total = numberValue(stats, ['total_users', 'totalUsers', 'users_count', 'users_total', 'total_accounts'], 'إجمالي المستخدمين')
    return { ...category, count, percent: total > 0 ? (count / total) * 100 : 0 }
  })

  return { stats: cards, alerts, distribution }
}

// أقصى ارتفاع لقائمة التنبيهات قبل ما يظهر الاسكرول: 3 صفوف (كل صف 93px)
// كبّره لو عايز تظهر صفوف أكتر، مثلاً 372 لـ 4 صفوف
const ALERTS_MAX_HEIGHT = 279

/* ---------- أدوات صغيرة ---------- */
const toArabicDigits = (n) =>
  Number(n)
    .toLocaleString('en-US')
    .replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])

/* ---------- كروت الإحصائيات ---------- */
const TONES = {
  green: { value: '#00A63E', soft: '#DCFCE7', wave: '#DCFCE780', trend: '#008236' },
  red: { value: '#E7000B', soft: '#FFE2E2', wave: '#FFE2E280', trend: '#C10007' },
  amber: { value: '#F59E0B', soft: '#FEF3C7', wave: '#FEF3C780', trend: '#D97706' },
  maroon: { value: '#B91C1C', soft: '#FEE2E2', wave: '#FEE2E280', trend: '#B91C1C' },
}

function StatCard({ stat }) {
  const t = TONES[stat.tone]
  return (
    <div
      className="relative h-full overflow-hidden rounded-2xl border border-gray-100 bg-white px-4 pt-3 pb-9 shadow-sm"
      style={{ minHeight: 114 }}
    >
      <svg
        className="absolute bottom-0 left-0 w-full"
        height="44"
        viewBox="0 0 300 44"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 30C50 8 110 44 170 24S270 10 300 22V44H0Z" fill={t.wave} />
      </svg>

      <div className="relative flex items-center justify-between gap-3">
        <div>
          <div className="text-[18px] text-slate-700">{stat.title}</div>
          <div className="text-[28px] font-bold leading-tight" style={{ color: t.value }}>
            {stat.value.toLocaleString('en-US')}
          </div>
          <div className="text-[16px] text-slate-400">{stat.hint}</div>
        </div>
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          style={{ background: t.soft, color: t.value }}
        >
          {stat.icon === 'drop' ? (
            // كارت الاستغاثات: اللوجو بدل أيقونة القطرة
            <img src={logo} alt="" style={{ height: 28 }} />
          ) : (
            <Icon name={stat.icon} size={22} />
          )}
        </div>
      </div>

      {Number.isFinite(stat.trend) && (
        <div
          dir="ltr"
          className="absolute bottom-2 left-4 text-xs font-bold"
          style={{ color: t.trend }}
        >
          ↑ {stat.trend}%
        </div>
      )}
    </div>
  )
}

/* ---------- التنبيهات العاجلة ---------- */
function AlertRow({ item, onReview }) {
  return (
    <div className="qt-alert-row flex items-center justify-between gap-4 border-t border-gray-100 px-6 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-bold text-white"
          style={{ background: '#FF6900' }}
        >
          {item.initial}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900">{item.name}</div>
          <div className="text-xs text-slate-400">{item.description}</div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-6">
        <div className="text-center leading-tight">
          <div className="text-lg font-bold" style={{ color: '#F54900' }}>
            {item.risk}
          </div>
          <div className="text-[16px] text-slate-400">مؤشر الخطر</div>
        </div>
        <button
          type="button"
          onClick={onReview}
          className="qt-review-btn inline-flex items-center gap-1.5"
          style={{
            padding: '6px 14px',
            borderRadius: 8,
            fontSize: 12,
          }}
        >
          <Icon name="eye" size={14} />
          <span>مراجعة</span>
        </button>
      </div>
    </div>
  )
}

/* ---------- إشعار النجاح ---------- */
function Toast({ show }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-8 z-50 flex justify-center">
      <div
        className={`flex items-center gap-3 rounded-xl px-7 py-3.5 text-sm text-white shadow-lg transition-opacity duration-300 ${
          show ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ background: DARK }}
      >
        <Icon name="check" size={22} style={{ color: '#00C950' }} />
        <span>تم تسجيل الدخول بنجاح — مرحباً بك</span>
      </div>
    </div>
  )
}

/* ---------- الصفحة ---------- */
export default function Dashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState(Boolean(location.state?.welcome))

  useEffect(() => {
    let alive = true
    getDashboardData()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  // امسح حالة الراوتر عشان الإشعار ما يظهرش تاني مع الـ Refresh
  useEffect(() => {
    if (location.state?.welcome) {
      navigate(location.pathname, { replace: true, state: null })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(false), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const alerts = useMemo(() => {
    if (!data) return []
    const q = query.trim()
    if (!q) return data.alerts
    return data.alerts.filter((a) => a.name.includes(q) || a.description.includes(q))
  }, [data, query])

  return (
    <Layout title="لوحة التحكم" query={query} onQuery={setQuery}>
      <style>{`
        /* اسكرول قائمة التنبيهات */
        .qt-scroll {
          overflow-y: auto;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          scrollbar-color: #D1D5DB transparent;
        }
        .qt-scroll::-webkit-scrollbar { width: 6px; }
        .qt-scroll::-webkit-scrollbar-track { background: transparent; }
        .qt-scroll::-webkit-scrollbar-thumb {
          background: #D1D5DB;
          border-radius: 999px;
        }
        .qt-scroll::-webkit-scrollbar-thumb:hover { background: #9CA3AF; }

        /* هافر صفوف التنبيهات */
        .qt-alert-row {
          background-color: #FFFFFF;
          transition: background-color .2s ease;
        }
        .qt-alert-row + .qt-alert-row { border-color: #F9FAFB; }
        .qt-alert-row:hover {
          background-color: #FFFCF8;
        }

        .qt-review-btn {
          background-color: #FEF2F2;
          border: 1px solid #FFE2E2;
          color: ${RED};
          cursor: pointer;
          transition: background-color .2s ease, border-color .2s ease,
            transform .1s ease;
        }
        /* لما الماوس يدخل على الصف: الزرار بيغمق (نفس لون البوردر) */
        .qt-alert-row:hover .qt-review-btn {
          background-color: #FFE2E2;
          border-color: #FFE2E2;
        }
        .qt-review-btn:focus-visible {
          outline: 2px solid ${RED};
          outline-offset: 2px;
        }
        .qt-review-btn:active {
          transform: scale(0.96);
        }
      `}</style>

      {error ? (
        <div className="py-20 text-center text-sm" style={{ color: RED }}>
          {error}
        </div>
      ) : !data ? (
        <div className="py-20 text-center text-sm text-slate-400">جاري التحميل...</div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* الإحصائيات */}
          <div className="row g-3">
            {data.stats.map((s) => (
              <div key={s.key} className="col-12 col-sm-6 col-xl-3">
                <StatCard stat={s} />
              </div>
            ))}
          </div>

          {/* التنبيهات العاجلة */}
          <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="flex items-center justify-between px-6 py-5">
              <div className="flex items-center gap-2.5">
                <div className="h-2.5 w-2.5 rounded-full" style={{ background: '#FF6900' }} />
                <div className="text-[18px] font-bold text-slate-900">
                  التنبيهات العاجلة — تحتاج تدخل فوري
                </div>
              </div>
              <div
                className="rounded-full px-3 py-1 text-xs"
                style={{ background: '#FFF7ED', color: '#F54900', border: '1px solid #FFD6A8' }}
              >
                {data.alerts.length} حالة نشطة
              </div>
            </div>

            {alerts.length === 0 ? (
              <div className="border-t border-gray-100 px-6 py-8 text-center text-sm text-slate-400">
                لا توجد نتائج مطابقة للبحث
              </div>
            ) : (
              <div className="qt-scroll" style={{ maxHeight: ALERTS_MAX_HEIGHT }}>
                {alerts.map((a) => (
                  <AlertRow
                    key={a.id}
                    item={a}
                    onReview={() => navigate(`/users/${a.userId}`)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* توزيع حالات الحسابات */}
          <section dir="ltr" className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="mb-4 text-sm font-bold text-slate-900">توزيع حالات الحسابات</div>
            <div className="flex flex-col gap-3">
              {data.distribution.map((d) => (
                <div key={d.key}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs text-slate-600">{d.label}</span>
                    <span className="text-[18px] font-bold text-slate-900">
                      {toArabicDigits(d.count)}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${d.percent}%`, background: d.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <Toast show={toast} />
    </Layout>
  )
}