/* cspell:disable */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout, { Icon, RED } from '../components/Layout'
import { BloodBadge, StatusBadge, riskTone } from '../components/Badges'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://api.qatrah.me')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

const authHeaders = () => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  return {
    Accept: 'application/json',
    'ngrok-skip-browser-warning': 'true',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

const BANNED = ['banned', 'auto_banned', 'blocked']
const REVIEW = ['under_review', 'pending_review', 'flagged', 'needs_review', 'review']

// الحالة من status أو account_status أو id_verification_status
function resolveStatus(u) {
  const raw = String(u.status ?? '').toLowerCase()
  const acc = String(u.account_status ?? '').toLowerCase()
  if (BANNED.includes(raw) || BANNED.includes(acc)) return 'banned'
  if (REVIEW.includes(raw) || REVIEW.includes(acc) || u.is_flagged === true || u.is_flagged === 1) return 'review'
  if (acc === 'verified' || raw === 'verified' || u.id_verification_status === 'verified') return 'verified'
  return 'active'
}

const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n) : 0
}

async function fetchUsersPage(page) {
  const response = await fetch(`${API_URL}/admin/users?page=${page}`, { headers: authHeaders() })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.message || 'تعذر تحميل المستخدمين')
  // الرد الحقيقي: { status, current_page, last_page?, data: [...] }
  let data = result?.data ?? result
  let meta = result
  if (data && !Array.isArray(data)) {
    meta = data
    data = data.data ?? data.users ?? data.items
  }
  if (!Array.isArray(data)) throw new Error('صيغة قائمة المستخدمين غير متوقعة من الخادم')
  const lastPage = Number(meta?.last_page ?? meta?.meta?.last_page ?? result?.last_page ?? result?.meta?.last_page ?? 1)
  return { list: data, lastPage: Number.isFinite(lastPage) ? lastPage : 1 }
}

async function getUsers() {
  const first = await fetchUsersPage(1)
  let all = first.list
  // باقي الصفحات (لو فيه أكتر من 20 مستخدم)
  for (let p = 2; p <= Math.min(first.lastPage, 50); p += 1) {
    all = all.concat((await fetchUsersPage(p)).list)
  }

  return all.map((user, index) => {
    const profile = user.profile ?? {}
    const name = user.name ?? user.full_name ?? profile.name ?? profile.full_name
      ?? user.username ?? `مستخدم ${index + 1}`
    const id = user.id ?? user.user_id ?? profile.id ?? profile.user_id ?? `row-${index + 1}`
    const status = resolveStatus(user)
    const colors = { review: '#FF6900', verified: '#00A63E', active: '#2B7FFF', banned: '#82181A' }
    const blood = user.bloodType ?? user.blood_type ?? user.blood_group ?? profile.blood_type ?? '—'
    return {
      ...user,
      id,
      name,
      city: String([user.city, user.governorate, user.city_name, user.address, user.address_text, profile.city, profile.address_text, profile.address].find((v) => v && String(v).trim()) ?? '—'),
      joinedAt: String(user.joinedAt ?? user.joined_at ?? user.created_at ?? '—').slice(0, 10),
      nationalId: String(user.nationalId ?? user.national_id ?? profile.national_id ?? '—'),
      bloodType: String(typeof blood === 'object' && blood ? blood.name ?? '—' : blood),
      // لو السيرفر مابعتش المؤشرات في القائمة بنعرض 0 بدل ما الصفحة تقع
      risk: num(user.risk ?? user.risk_score ?? user.ai_risk_score),
      trust: num(user.trust ?? user.trust_score ?? user.trust_points),
      status,
      avatarColor: colors[status] ?? '#2B7FFF',
    }
  })
}

// الصفوف دي بتتلوّن بخلفية كريمي زي التصميم
const FLAGGED = new Set(['review', 'banned'])

/* ---------- عناصر صغيرة ---------- */
function Switch({ checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer select-none items-center gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        dir="ltr"
        onClick={() => onChange(!checked)}
        className="qt-switch"
        style={{ background: checked ? RED : '#E5E7EB' }}
      >
        <span style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }} />
      </button>
      <span className="text-sm" style={{ color: '#4A5565' , fontSize: 16 , fontWeight: 500 }}>
        {label}
      </span>
    </label>
  )
}

// رقم + شريط (الشريط بيتملي من الشمال زي التصميم)
function MeterCell({ value, barColor, textColor }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="text-end text-lg font-bold"
        style={{ minWidth: 24, color: textColor }}
      >
        {value}
      </span>
      <div
        dir="ltr"
        className="overflow-hidden"
        style={{ width: 68, height: 6, borderRadius: 999, background: '#F3F4F6' }}
      >
        <div
          style={{
            width: `${Math.min(100, Math.max(0, value))}%`,
            minWidth: 4,
            height: '100%',
            borderRadius: 999,
            background: barColor,
          }}
        />
      </div>
    </div>
  )
}

function UserMeta({ user }) {
  const hasCity = user.city && user.city !== '—'
  return (
    <>
      {hasCity && (
        <div className="truncate text-[15px]" style={{ color: '#99A1AF', marginTop: 2 }} title={user.city}>
          {user.city}
        </div>
      )}
      <div className="text-[15px]" style={{ color: '#99A1AF', marginTop: 2 }}>
        انضم <span dir="ltr">{user.joinedAt}</span>
      </div>
    </>
  )
}

function UserRow({ user, onView }) {
  const risk = riskTone(user.risk)
  return (
    <tr className={`qt-user-row ${FLAGGED.has(user.status) ? 'is-flagged' : ''}`}>
      <td>
        <div className="flex items-center gap-3">
          <div
            className="flex shrink-0 items-center justify-center rounded-full font-bold text-white"
            style={{ width: 40, height: 40, background: user.avatarColor }}
          >
            {user.name.trim()[0]}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[18px] font-semibold" style={{ color: '#101828' }}>
              {user.name}
            </div>
            <UserMeta user={user} />
          </div>
        </div>
      </td>

      <td>
        <span
          dir="ltr"
          className="qt-mono inline-block"
          style={{
            padding: '4px 12px',
            borderRadius: 8,
            background: '#F9FAFB',
            border: '1px solid #F3F4F6',
            color: '#6A7282',
            fontSize: 15,
            letterSpacing: '0.04em',
          }}
        >
          {user.nationalId}
        </span>
      </td>

      <td>
        <BloodBadge type={user.bloodType} />
      </td>

      <td>
        <MeterCell value={user.risk} barColor={risk.bar} textColor={risk.text} />
      </td>

      <td>
        <MeterCell value={user.trust} barColor="#05DF72" textColor="#00A63E" />
      </td>

      <td>
        <StatusBadge status={user.status} />
      </td>

      <td>
        <button
          type="button"
          className="qt-view-btn inline-flex items-center gap-1.5"
          onClick={() => onView(user.id)}
        >
          <span>عرض</span>
          <Icon name="eye" size={15} />
        </button>
      </td>
    </tr>
  )
}

// شريط بعنوان ورقم (الشريط بيتملي من الشمال زي التصميم)
function Meter({ label, value, barColor, textColor }) {
  return (
    <div>
      <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
        <span className="text-xs" style={{ color: '#99A1AF' }}>
          {label}
        </span>
        <span className="text-[15px] font-bold" style={{ color: textColor }}>
          {value}
        </span>
      </div>
      <div
        dir="ltr"
        className="overflow-hidden"
        style={{ height: 6, borderRadius: 999, background: '#F3F4F6' }}
      >
        <div
          style={{
            width: `${Math.min(100, Math.max(0, value))}%`,
            minWidth: 4,
            height: '100%',
            borderRadius: 999,
            background: barColor,
          }}
        />
      </div>
    </div>
  )
}

// كارت المستخدم: الكارت كله بيفتح صفحة التفاصيل
function UserCard({ user, onView }) {
  const risk = riskTone(user.risk)
  const open = () => onView(user.id)
  return (
    <div
      role="link"
      tabIndex={0}
      aria-label={`عرض تفاصيل ${user.name}`}
      className={`qt-user-card ${FLAGGED.has(user.status) ? 'is-flagged' : ''}`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          open()
        }
      }}
    >
      <div className="flex items-start justify-between" style={{ gap: 12 }}>
        <div className="flex min-w-0 items-center" style={{ gap: 12 }}>
          <div
            className="flex shrink-0 items-center justify-center font-bold text-white"
            style={{
              width: 48,
              height: 48,
              borderRadius: 999,
              background: user.avatarColor,
              fontSize: 20,
            }}
          >
            {user.name.trim()[0]}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[18px] font-semibold" style={{ color: '#101828' }}>
              {user.name}
            </div>
            <UserMeta user={user} />
          </div>
        </div>
        <BloodBadge type={user.bloodType} />
      </div>

      <div
        dir="ltr"
        className="qt-mono"
        style={{
          padding: '6px 12px',
          borderRadius: 8,
          background: '#F9FAFB',
          border: '1px solid #F3F4F6',
          color: '#6A7282',
          fontSize: 15,
          letterSpacing: '0.04em',
          textAlign: 'center',
        }}
      >
        {user.nationalId}
      </div>

      <div className="grid grid-cols-2" style={{ gap: 16 }}>
        <Meter label="مؤشر الخطر" value={user.risk} barColor={risk.bar} textColor={risk.text} />
        <Meter label="نقاط الثقة" value={user.trust} barColor="#05DF72" textColor="#00A63E" />
      </div>

      <div
        className="flex items-center justify-between"
        style={{ borderTop: '1px solid #F3F4F6', paddingTop: 14 }}
      >
        <StatusBadge status={user.status} />
        <span className="qt-card-cta inline-flex items-center text-[17px]" style={{ gap: 6 }}>
          <span>عرض التفاصيل</span>
          <Icon name="eye" size={17} />
        </span>
      </div>
    </div>
  )
}

/* ---------- الصفحة ---------- */
const COLUMNS = [
  { label: 'الاسم', width: '24%' },
  { label: 'الرقم القومي', width: '17%' },
  { label: 'الدم', width: '8%' },
  { label: 'مؤشر الخطر', width: '16%' },
  { label: 'نقاط الثقة', width: '13%' },
  { label: 'الحالة', width: '12%' },
  { label: '', width: '10%' },
]

export default function Users() {
  const navigate = useNavigate()
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [flaggedOnly, setFlaggedOnly] = useState(false)

  useEffect(() => {
    let alive = true
    getUsers()
      .then((d) => alive && setUsers(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  const rows = useMemo(() => {
    if (!users) return []
    const q = query.trim().toLowerCase()
    return users.filter((u) => {
      if (flaggedOnly && u.status !== 'review') return false
      if (!q) return true
      return (
        u.name.includes(q) ||
        u.city.includes(q) ||
        u.nationalId.includes(q) ||
        u.bloodType.toLowerCase() === q
      )
    })
  }, [users, query, flaggedOnly])

  return (
    <Layout query={query} onQuery={setQuery}>
      <style>{`
        .qt-switch {
          position: relative;
          width: 44px;
          height: 24px;
          padding: 0;
          border: 0;
          border-radius: 999px;
          cursor: pointer;
          transition: background-color .2s ease;
        }
        .qt-switch > span {
          position: absolute;
          top: 2px;
          left: 2px;
          width: 20px;
          height: 20px;
          border-radius: 999px;
          background: #fff;
          box-shadow: 0 1px 3px rgba(0, 0, 0, .2);
          transition: transform .2s ease;
        }
        .qt-switch:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }

        .qt-table {
          width: 100%;
          min-width: 980px;
          table-layout: fixed;
          border-collapse: collapse;
        }
        .qt-table th {
          height: 48px;
          padding: 0 16px;
          text-align: start;
          font-size: 13px;
          font-weight: 600;
          color: #99A1AF;
          background: #FBFCFC;
          border-bottom: 1px solid #F3F4F6;
        }
        .qt-table td {
          padding: 14px 16px;
          vertical-align: middle;
          overflow: hidden;
        }
        .qt-user-row { background: #FFFFFF; transition: background-color .2s ease; }
        .qt-user-row + .qt-user-row { border-top: 1px solid #F9FAFB; }
        .qt-user-row.is-flagged { background: #FFFDFA; }
        .qt-user-row:hover { background: #FFF9F1; }

        .qt-view-btn {
          height: 32px;
          padding: 0 16px;
          border-radius: 10px;
          border: 1px solid #F3F4F6;
          background: #FFFFFF;
          color: #6A7282;
          font-size: 13px;
          cursor: pointer;
          transition: background-color .2s ease, border-color .2s ease, transform .1s ease;
        }
        .qt-view-btn:hover,
        .qt-view-btn:focus-visible {
          background: ${RED};
          border-color: ${RED};
          color: #FFFFFF;
        }
        .qt-view-btn:active { transform: scale(0.96); }
        .qt-view-btn:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }

        /* الجدول على الشاشات الكبيرة، والكروت على الموبايل والتابلت */
        .qt-cards { display: grid; }
        .qt-desk { display: none; }
        @media (min-width: 1024px) {
          .qt-cards { display: none; }
          .qt-desk { display: block; }
        }

        .qt-cards {
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 16px;
        }
        .qt-user-card {
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding: 18px;
          background: #FFFFFF;
          border: 1px solid #F3F4F6;
          border-radius: 16px;
          box-shadow: 0 1px 2px rgba(16, 24, 40, .05);
          cursor: pointer;
          transition: transform .15s ease, box-shadow .2s ease, border-color .2s ease;
        }
        .qt-user-card.is-flagged { background: #FFFDFA; border-color: #FDE8D3; }
        .qt-user-card:hover {
          transform: translateY(-2px);
          border-color: #FECACA;
          box-shadow: 0 8px 20px rgba(16, 24, 40, .08);
        }
        .qt-user-card:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }
        .qt-card-cta { color: #99A1AF; transition: color .2s ease; }
        .qt-user-card:hover .qt-card-cta { color: ${RED}; }

        .qt-mono {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace;
        }
      `}</style>

      <div className="flex flex-col gap-4">
        <Switch
          checked={flaggedOnly}
          onChange={setFlaggedOnly}
          label="عرض المشكوك فيهم فقط (Flagged by AI)"
        />

        {error ? (
          <div className="py-16 text-center text-sm" style={{ color: RED }}>
            {error}
          </div>
        ) : !users ? (
          <div className="py-16 text-center text-[15px] text-slate-400">جاري التحميل...</div>
        ) : rows.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">لا توجد نتائج مطابقة</div>
        ) : (
          <>
            {/* موبايل وتابلت: كروت */}
            <div className="qt-cards">
              {rows.map((u) => (
                <UserCard key={u.id} user={u} onView={(id) => navigate(`/users/${id}`)} />
              ))}
            </div>

            {/* ديسكتوب: الجدول زي ما كان */}
            <section className="qt-desk overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="qt-table">
                  <colgroup>
                    {COLUMNS.map((c, i) => (
                      <col key={i} style={{ width: c.width }} />
                    ))}
                  </colgroup>
                  <thead>
                    <tr>
                      {COLUMNS.map((c, i) => (
                        <th key={i} scope="col">
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((u) => (
                      <UserRow key={u.id} user={u} onView={(id) => navigate(`/users/${id}`)} />
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </Layout>
  )
}