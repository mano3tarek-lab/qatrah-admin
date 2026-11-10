/* cspell:disable */
import { useEffect, useMemo, useState } from 'react'
import Layout, { RED } from '../components/Layout'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://patchier-reece-ungnarled.ngrok-free.dev')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

const ROLE_LABELS = {
  user: 'مستخدم',
  admin: 'مشرف',
  super_admin: 'مشرف عام',
  donor: 'متبرع',
  recipient: 'مستفيد',
  patient: 'مريض',
}

async function fetchDeletedPage(page) {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  const response = await fetch(`${API_URL}/admin/users/deleted-accounts?page=${page}`, {
    headers: {
      Accept: 'application/json',
      'ngrok-skip-browser-warning': 'true',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.message || 'تعذر تحميل الحسابات المحذوفة')
  // الرد المقسّم لصفحات (Laravel paginate) بيحط القائمة في data.data
  const data = result?.data ?? result
  const list = Array.isArray(data) ? data : data?.data ?? data?.accounts ?? data?.users ?? data?.items
  if (!Array.isArray(list)) {
    console.warn('[Qatrah] رد deleted-accounts غير متوقع:', result)
    throw new Error('صيغة الحسابات المحذوفة غير متوقعة من الخادم')
  }
  return { list, lastPage: Number(data?.last_page ?? result?.last_page ?? 1) || 1 }
}

async function getDeletedAccounts() {
  const first = await fetchDeletedPage(1)
  let all = first.list
  for (let p = 2; p <= Math.min(first.lastPage, 50); p += 1) {
    all = all.concat((await fetchDeletedPage(p)).list)
  }
  // الحقول: id, name, email, role, reason, deleted_at
  return all.map((account, index) => {
    const role = account.role ? String(account.role) : ''
    return {
      ...account,
      id: account.id ?? index,
      name: String(account.name ?? '—'),
      email: String(account.email ?? '—'),
      role,
      roleLabel: role ? ROLE_LABELS[role.toLowerCase()] ?? role : '',
      // 2026-11-09T21:03:50.000000Z -> 2026-11-09
      deletedAt: String(account.deleted_at ?? '—').slice(0, 10),
      reason: String(account.reason ?? '—'),
    }
  })
}

const COLUMNS = [
  { label: 'الاسم', width: '25%' },
  { label: 'البريد الإلكتروني', width: '23%' },
  { label: 'تاريخ الحذف', width: '19%' },
  { label: 'سبب الحذف', width: '33%' },
]

export default function DeletedAccounts() {
  const [accounts, setAccounts] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    let alive = true
    getDeletedAccounts()
      .then((d) => alive && setAccounts(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  const rows = useMemo(() => {
    if (!accounts) return []
    const q = query.trim().toLowerCase()
    if (!q) return accounts
    return accounts.filter(
      (a) =>
        a.name.includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.reason.includes(q) ||
        a.roleLabel.includes(q),
    )
  }, [accounts, query])

  return (
    <Layout title="الحسابات المحذوفة" query={query} onQuery={setQuery}>
      <style>{`
        .qt-deleted-table {
          width: 100%;
          min-width: 860px;
          table-layout: fixed;
          border-collapse: collapse;
        }
        .qt-deleted-table th {
          height: 44px;
          padding: 0 24px;
          text-align: start;
          font-size: 12px;
          font-weight: 600;
          color: #99A1AF;
          background: #FBFCFC;
        }
        .qt-deleted-table td {
          padding: 14px 24px;
          vertical-align: middle;
          font-size: 14px;
        }
        .qt-deleted-row { background: #FFFFFF; transition: background-color .2s ease; }
        .qt-deleted-row + .qt-deleted-row { border-top: 1px solid #F3F4F6; }
        .qt-deleted-row:hover { background: #FAFAFB; }
        .qt-deleted-role {
          display: inline-block;
          padding: 2px 10px;
          border-radius: 999px;
          background: #F3F4F6;
          border: 1px solid #E5E7EB;
          color: #6A7282;
          font-size: 11px;
          font-weight: 600;
          line-height: 1.6;
        }
        .qt-deleted-name {
          font-size: 15px;
          color: #6A7282;
          text-decoration: line-through;
          text-decoration-color: #99A1AF;
        }
      `}</style>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-[20px]">
          <h2 className="m-0" style={{ color: '#101828', fontSize: 16, fontWeight: 700 }}>
            أرشيف الحسابات المحذوفة
          </h2>
          <p className="mb-0 mt-[4px]" style={{ color: '#99A1AF', fontSize: 12.5 }}>
            جميع الحسابات التي تم حذفها — سواء بطلب المستخدم أو قرار الإدارة
          </p>
        </div>

        {error ? (
          <div className="py-16 text-center text-sm" style={{ color: RED }}>
            {error}
          </div>
        ) : !accounts ? (
          <div className="py-16 text-center text-sm text-slate-400">جاري التحميل...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="qt-deleted-table">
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
                    <td colSpan={COLUMNS.length} className="py-12 text-center text-sm text-slate-400">
                      لا توجد حسابات مطابقة
                    </td>
                  </tr>
                ) : (
                  rows.map((a) => (
                    <tr key={a.id} className="qt-deleted-row">
                      <td>
                        <div className="flex items-center gap-[12px]">
                          <div
                            className="flex shrink-0 items-center justify-center rounded-full text-sm font-bold"
                            style={{ width: 40, height: 40, background: '#F3F4F6', color: '#99A1AF' }}
                          >
                            {a.name.trim()[0]}
                          </div>
                          <div className="flex min-w-0 flex-col items-start gap-[4px]">
                            <span className="qt-deleted-name max-w-full truncate">{a.name}</span>
                            {a.roleLabel && <span className="qt-deleted-role">{a.roleLabel}</span>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span dir="ltr" className="inline-block" style={{ color: '#99A1AF', fontSize: 14 }}>
                          {a.email}
                        </span>
                      </td>
                      <td>
                        <span dir="ltr" className="inline-block" style={{ color: '#6A7282', fontSize: 14 }}>
                          {a.deletedAt}
                        </span>
                      </td>
                      <td style={{ color: '#6A7282', fontSize: 14, lineHeight: 1.6 }}>{a.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Layout>
  )
}