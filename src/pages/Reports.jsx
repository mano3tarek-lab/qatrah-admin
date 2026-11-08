/* cspell:disable */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Layout, { Icon, RED } from '../components/Layout'
import ConfirmDialog from '../components/Confirmdialog'
import Toast from '../components/Toast'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://patchier-reece-ungnarled.ngrok-free.dev')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

async function reportRequest(path, method = 'GET') {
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
  if (!response.ok) throw new Error(result?.message || 'تعذر تنفيذ طلب البلاغ')
  return result?.data ?? result
}

async function getReports() {
  const data = await reportRequest('/admin/reports?status=pending&page=1')
  // الرد المقسّم لصفحات (Laravel paginate) بيحط القائمة في data.data
  const list = Array.isArray(data) ? data : data?.data ?? data?.reports ?? data?.items
  if (!Array.isArray(list)) {
    console.warn('[Qatrah] رد reports غير متوقع:', data)
    throw new Error('صيغة قائمة البلاغات غير متوقعة من الخادم')
  }
  return list.map((report) => {
    const reporter = report.reporter
    const reportedUser = report.reported_user ?? report.reportedUser
      ?? (typeof report.reported === 'object' ? report.reported : {})
    return {
      ...report,
      id: report.id ?? report.report_id,
      reporter: (typeof reporter === 'object' ? reporter.name ?? reporter.full_name : reporter)
        ?? report.reporter_name ?? report.reporter_full_name ?? '—',
      reported: report.reported_user_name ?? report.reported_name
        ?? (typeof report.reported === 'object' ? undefined : report.reported)
        ?? reportedUser.name ?? reportedUser.full_name ?? '—',
      reportedUserId: report.reportedUserId ?? report.reported_user_id ?? reportedUser.id ?? reportedUser.user_id,
      reason: report.reason ?? report.report_reason ?? report.reason_label ?? '—',
      details: report.details ?? report.description ?? report.message ?? '—',
      date: String(report.date ?? report.created_at ?? '—').slice(0, 10),
      status: report.status ?? 'pending',
    }
  })
}

const approveReport = (id) => reportRequest(`/admin/reports/${encodeURIComponent(id)}/approve`, 'POST')
const rejectReport = (id) => reportRequest(`/admin/reports/${encodeURIComponent(id)}/reject`, 'POST')

/* ---------- حالات البلاغ ---------- */
const STATUS = {
  pending: { label: 'معلق', bg: '#FEFCE8', border: '#FEF3C6', color: '#A65F00', icon: null },
  approved: { label: 'مقبول', bg: '#F0FDF4', border: '#DCFCE7', color: '#008236', icon: 'check' },
  rejected: { label: 'مرفوض', bg: '#F9FAFB', border: '#F3F4F6', color: '#4A5565', icon: null },
}

// إعدادات نافذة التأكيد لكل إجراء
const DIALOGS = {
  approve: {
    icon: 'alert',
    color: RED,
    soft: '#FFEDD4',
    iconColor: '#F54900',
    title: 'قبول البلاغ',
    text: 'هل تؤكد قبول هذا البلاغ؟ سيتم اتخاذ الإجراء اللازم ضد المستخدم المُبلَّغ عنه.',
    confirmLabel: 'قبول البلاغ',
    done: 'تم قبول البلاغ',
    run: approveReport,
    result: 'approved',
  },
  reject: {
    icon: 'x',
    color: '#364153',
    soft: '#F3F4F6',
    iconColor: '#4A5565',
    title: 'رفض البلاغ',
    text: 'هل تؤكد رفض هذا البلاغ وإغلاقه كبلاغ كيدي أو غير مبرر؟',
    confirmLabel: 'رفض وإغلاق البلاغ',
    done: 'تم رفض البلاغ',
    run: rejectReport,
    result: 'rejected',
  },
}

const COLUMNS = [
  { label: 'المُبلِّغ', width: '12%' },
  { label: 'المُبلَّغ عنه', width: '13.5%' },
  { label: 'سبب البلاغ', width: '13.5%' },
  { label: 'التفاصيل', width: '24%' },
  { label: 'التاريخ', width: '11%' },
  { label: 'الحالة', width: '9%' },
  { label: 'إجراءات', width: '17%' },
]

/* ---------- عناصر صغيرة ---------- */
function StatusPill({ status }) {
  const s = STATUS[status]
  if (!s) return null
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap"
      style={{
        padding: '6px 14px',
        borderRadius: 999,
        fontSize: 13,
        fontWeight: 600,
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
      }}
    >
      {s.icon && <Icon name={s.icon} size={14} strokeWidth={2.4} />}
      <span>{s.label}</span>
    </span>
  )
}

function ReportRow({ report, onAction }) {
  const pending = report.status === 'pending'
  return (
    <tr className="qt-report-row">
      <td>
        <span className="font-semibold" style={{ color: '#101828' }}>
          {report.reporter}
        </span>
      </td>

      <td>
        {report.reportedUserId ? (
          <Link to={`/users/${report.reportedUserId}`} className="qt-reported-link">
            {report.reported}
          </Link>
        ) : (
          <span className="font-semibold" style={{ color: '#C10007' }}>
            {report.reported}
          </span>
        )}
      </td>

      <td>
        <span
          className="inline-block whitespace-nowrap"
          style={{
            padding: '6px 12px',
            borderRadius: 8,
            background: '#FFF7ED',
            border: '1px solid #FFEDD4',
            color: '#CA3500',
            fontSize: 11,
            fontWeight: 600,
            lineHeight: 1.5,
          }}
        >
          {report.reason}
        </span>
      </td>

      <td>
        <div className="qt-report-details" title={report.details}>
          {report.details}
        </div>
      </td>

      <td>
        <span dir="ltr" style={{ color: '#99A1AF', fontSize: 13 }}>
          {report.date}
        </span>
      </td>

      <td>
        <StatusPill status={report.status} />
      </td>

      <td>
        {pending && (
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              className="qt-rep-btn is-accept"
              onClick={() => onAction('approve', report)}
            >
              <span>قبول</span>
              <Icon name="check" size={14} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              className="qt-rep-btn is-reject"
              onClick={() => onAction('reject', report)}
            >
              <span>رفض</span>
              <Icon name="x" size={14} strokeWidth={2.2} />
            </button>
          </div>
        )}
      </td>
    </tr>
  )
}

/* ---------- الصفحة ---------- */
export default function Reports() {
  const [reports, setReports] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [pendingAction, setPendingAction] = useState(null) // { kind, report }
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let alive = true
    getReports()
      .then((d) => alive && setReports(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const rows = useMemo(() => {
    if (!reports) return []
    const q = query.trim()
    if (!q) return reports
    return reports.filter(
      (r) =>
        r.reporter.includes(q) ||
        r.reported.includes(q) ||
        r.reason.includes(q) ||
        r.details.includes(q),
    )
  }, [reports, query])

  const pendingCount = reports ? reports.filter((r) => r.status === 'pending').length : 0

  const confirmAction = async () => {
    const { kind, report } = pendingAction
    const cfg = DIALOGS[kind]
    setBusy(true)
    try {
      const res = await cfg.run(report.id)
      const status = res?.status ?? cfg.result
      setReports((list) => list.map((r) => (r.id === report.id ? { ...r, status } : r)))
      setToast({ text: cfg.done })
    } catch (e) {
      setToast({ text: e.message, error: true })
    } finally {
      setBusy(false)
      setPendingAction(null)
    }
  }

  const dialog = pendingAction ? DIALOGS[pendingAction.kind] : null

  return (
    <Layout title="البلاغات" query={query} onQuery={setQuery}>
      <style>{`
        .qt-reports-table {
          width: 100%;
          min-width: 1040px;
          table-layout: fixed;
          border-collapse: collapse;
        }
        .qt-reports-table th {
          height: 44px;
          padding: 0 16px;
          text-align: start;
          font-size: 12px;
          font-weight: 600;
          color: #99A1AF;
          background: #FBFCFC;
        }
        .qt-reports-table td {
          padding: 12px 16px;
          vertical-align: middle;
          font-size: 14px;
        }
        .qt-report-row { background: #FFFFFF; transition: background-color .2s ease; }
        .qt-report-row + .qt-report-row { border-top: 1px solid #F3F4F6; }
        .qt-report-row:hover { background: #FAFAFB; }

        .qt-report-details {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          font-size: 12px;
          line-height: 1.6;
          color: #6A7282;
        }

        .qt-reported-link {
          font-weight: 600;
          color: #C10007;
          text-decoration: none;
        }
        .qt-reported-link:hover { color: ${RED}; text-decoration: underline; }

        .qt-rep-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 32px;
          padding: 0 14px;
          border: 0;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: filter .15s ease, background-color .15s ease, transform .1s ease;
        }
        .qt-rep-btn:active { transform: scale(0.96); }
        .qt-rep-btn:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }
        .qt-rep-btn.is-accept { background: ${RED}; color: #FFFFFF; }
        .qt-rep-btn.is-accept:hover { filter: brightness(.92); }
        .qt-rep-btn.is-reject { background: #F3F4F6; color: #364153; }
        .qt-rep-btn.is-reject:hover { background: #E5E7EB; }
      `}</style>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-[18px]">
          <h2 className="m-0 text-base font-bold" style={{ color: '#101828', fontSize: 16, fontWeight: 700 }}>
            إدارة البلاغات والشكاوى
          </h2>
          {reports && (
            <span
              className="whitespace-nowrap text-xs"
              style={{
                padding: '4px 12px',
                borderRadius: 999,
                background: '#FFF7ED',
                border: '1px solid #FFE4C4',
                color: '#F54900',
              }}
            >
              {pendingCount} بلاغ معلق
            </span>
          )}
        </div>

        {error ? (
          <div className="py-16 text-center text-sm" style={{ color: RED }}>
            {error}
          </div>
        ) : !reports ? (
          <div className="py-16 text-center text-sm text-slate-400">جاري التحميل...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="qt-reports-table">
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
                      لا توجد بلاغات مطابقة
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <ReportRow
                      key={r.id}
                      report={r}
                      onAction={(kind, report) => setPendingAction({ kind, report })}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {dialog && (
        <ConfirmDialog
          icon={dialog.icon}
          color={dialog.color}
          soft={dialog.soft}
          iconColor={dialog.iconColor}
          title={dialog.title}
          text={dialog.text}
          confirmLabel={dialog.confirmLabel}
          busy={busy}
          onConfirm={confirmAction}
          onClose={() => setPendingAction(null)}
        />
      )}

      <Toast toast={toast} />
    </Layout>
  )
}