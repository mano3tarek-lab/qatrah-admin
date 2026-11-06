/* cspell:disable */
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/logo-light.png'
import Layout, { Icon, RED, DARK } from '../components/Layout'
import { getDashboardData } from '../services/api'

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
          <div className="text-[13px] text-slate-700">{stat.title}</div>
          <div className="text-[28px] font-bold leading-tight" style={{ color: t.value }}>
            {stat.value.toLocaleString('en-US')}
          </div>
          <div className="text-[11px] text-slate-400">{stat.hint}</div>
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
          <div className="text-[10px] text-slate-400">مؤشر الخطر</div>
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
    <Layout query={query} onQuery={setQuery}>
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
                <div className="text-[15px] font-bold text-slate-900">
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
                    <span className="text-[13px] font-bold text-slate-900">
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