/* cspell:disable */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout, { Icon, RED } from '../components/Layout'
import { BloodBadge, StatusBadge, riskTone } from '../components/Badges'
import { getUsers } from '../services/api'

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
      <span className="text-sm" style={{ color: '#4A5565' }}>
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
        className="text-end text-sm font-bold"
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
            <div className="truncate text-[15px] font-semibold" style={{ color: '#101828' }}>
              {user.name}
            </div>
            <div className="truncate text-xs" style={{ color: '#99A1AF' }}>
              {user.city} • انضم <span dir="ltr">{user.joinedAt}</span>
            </div>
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
            fontSize: 13,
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

        .qt-mono {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace;
        }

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
        /* هافر زرار عرض: خلفية حمراء ونص وأيقونة بيضا */
        .qt-view-btn:hover,
        .qt-view-btn:focus-visible {
          background: ${RED};
          border-color: ${RED};
          color: #FFFFFF;
        }
        .qt-view-btn:active { transform: scale(0.96); }
        .qt-view-btn:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }
      `}</style>

      <div className="flex flex-col gap-4">
        <Switch
          checked={flaggedOnly}
          onChange={setFlaggedOnly}
          label="عرض المشكوك فيهم فقط (Flagged by AI)"
        />

        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          {error ? (
            <div className="py-16 text-center text-sm" style={{ color: RED }}>
              {error}
            </div>
          ) : !users ? (
            <div className="py-16 text-center text-sm text-slate-400">جاري التحميل...</div>
          ) : (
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
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={COLUMNS.length}
                        className="py-12 text-center text-sm text-slate-400"
                      >
                        لا توجد نتائج مطابقة
                      </td>
                    </tr>
                  ) : (
                    rows.map((u) => (
                      <UserRow key={u.id} user={u} onView={(id) => navigate(`/users/${id}`)} />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </Layout>
  )
}