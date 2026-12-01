/* cspell:disable */
import { useEffect, useMemo, useState } from 'react'
import Layout, { Icon, RED, DARK, initialOf } from '../components/Layout'
import ConfirmDialog from '../components/Confirmdialog'
import Toast from '../components/Toast'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://api.qatrah.me')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

async function adminsRequest(path, method = 'GET', body) {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'ngrok-skip-browser-warning': 'true',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const errors = result?.errors ? Object.values(result.errors).flat().join(' ') : ''
    throw new Error(errors || result?.message || 'تعذر تنفيذ طلب إدارة المشرفين')
  }
  return result?.data ?? result
}

function normalizeAdmin(admin) {
  let currentAdmin
  try {
    currentAdmin = JSON.parse(localStorage.getItem('admin') || 'null')
  } catch {
    currentAdmin = null
  }
  const id = admin.id ?? admin.admin_id
  if (id === undefined) throw new Error('بيانات مشرف غير مكتملة من الخادم')
  return {
    ...admin,
    id,
    name: admin.name ?? admin.full_name ?? '—',
    email: admin.email ?? '—',
    phone: admin.phone ?? '—',
    is_super_admin: admin.is_super_admin === true || admin.is_super_admin === 1 || admin.is_super_admin === '1',
    status: admin.status ?? (admin.is_active === false || admin.is_active === 0 ? 'disabled' : 'active'),
    created_at: (() => {
      const raw =
        admin.created_at ?? admin.createdAt ?? admin.joined_at ?? admin.joinedAt ??
        admin.created ?? admin.registered_at ?? admin.date ?? null
      return raw ? String(raw).slice(0, 10) : '—'
    })(),
    is_self: Boolean(admin.is_self || (currentAdmin?.email && currentAdmin.email === admin.email)),
  }
}

async function getAdmins() {
  const result = await adminsRequest('/admin/admins')
  // الرد المقسّم لصفحات (Laravel paginate) بيحط القائمة في data.data
  const data = result?.admins ?? result?.items ?? result?.data ?? result
  if (!Array.isArray(data)) {
    console.warn('[Qatrah] رد admins غير متوقع:', result)
    throw new Error('صيغة قائمة المشرفين غير متوقعة من الخادم')
  }
  return data.map(normalizeAdmin)
}

async function createAdmin(payload) {
  const result = await adminsRequest('/admin/admins', 'POST', payload)
  const admin = result?.admin ?? result
  if (!admin || typeof admin !== 'object') throw new Error('استجابة إنشاء المشرف غير متوقعة')
  return normalizeAdmin(admin)
}

const disableAdmin = (id) => adminsRequest(`/admin/admins/${encodeURIComponent(id)}/disable`, 'POST')
const enableAdmin = (id) => adminsRequest(`/admin/admins/${encodeURIComponent(id)}/enable`, 'POST')
const deleteAdmin = (id) => adminsRequest(`/admin/admins/${encodeURIComponent(id)}`, 'DELETE')

const COLUMNS = [
  { label: 'الاسم', width: '26%' },
  { label: 'البريد الإلكتروني', width: '24%' },
  { label: 'رقم الهاتف', width: '14%' },
  { label: 'الحالة', width: '9%' },
  { label: 'تاريخ الإنشاء', width: '12%' },
  { label: 'إجراءات', width: '15%' },
]

// إعدادات نافذة التأكيد لكل إجراء
const DIALOGS = {
  disable: {
    icon: 'ban',
    color: '#F54900',
    soft: '#FFEDD4',
    title: 'تعطيل المشرف',
    text: (a) => `هل تؤكد تعطيل حساب "${a.name}"؟ لن يتمكن من تسجيل الدخول حتى يتم تفعيله مرة أخرى.`,
    confirmLabel: 'تعطيل الحساب',
    done: 'تم تعطيل المشرف',
    run: disableAdmin,
  },
  enable: {
    icon: 'check',
    color: '#00A63E',
    soft: '#DCFCE7',
    title: 'تفعيل المشرف',
    text: (a) => `هل تؤكد تفعيل حساب "${a.name}"؟ سيتمكن من تسجيل الدخول فوراً.`,
    confirmLabel: 'تفعيل الحساب',
    done: 'تم تفعيل المشرف',
    run: enableAdmin,
  },
  delete: {
    icon: 'trash',
    color: RED,
    soft: '#FFE2E2',
    title: 'حذف المشرف',
    text: (a) => `هل تؤكد حذف حساب "${a.name}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`,
    confirmLabel: 'حذف المشرف',
    done: 'تم حذف المشرف',
    run: deleteAdmin,
  },
}

/* ---------- عناصر صغيرة ---------- */
function StatusPill({ status }) {
  const on = status === 'active'
  return (
    <span
      className="inline-flex items-center whitespace-nowrap"
      style={{
        padding: '4px 12px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 500,
        background: on ? '#F0FDF4' : '#F3F4F6',
        border: `1px solid ${on ? '#DCFCE7' : '#E5E7EB'}`,
        color: on ? '#008236' : '#4A5565',
      }}
    >
      {on ? 'مفعّل' : 'معطّل'}
    </span>
  )
}

function Dot() {
  return (
    <span
      aria-hidden="true"
      style={{ width: 4, height: 4, borderRadius: 1, background: '#D1D5DC', display: 'inline-block' }}
    />
  )
}

/* ---------- نافذة إنشاء مشرف ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^\+?\d{10,15}$/
const EMPTY = { name: '', email: '', phone: '', password: '', confirm: '', is_super_admin: false }

function CreateModal({ onClose, onCreate }) {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((er) => ({ ...er, [key]: undefined }))
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (busy) return
    const er = {}
    if (!form.name.trim()) er.name = 'الاسم مطلوب'
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'أدخل بريداً إلكترونياً صحيحاً'
    if (!PHONE_RE.test(form.phone.replace(/\s/g, ''))) er.phone = 'أدخل رقم هاتف صحيح'
    if (form.password.length < 6) er.password = 'يجب ألا تقل عن 6 أحرف'
    if (form.confirm !== form.password) er.confirm = 'كلمتا المرور غير متطابقتين'
    setErrors(er)
    if (Object.keys(er).length) return

    setBusy(true)
    try {
      await onCreate({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\s/g, ''),
        password: form.password,
        password_confirmation: form.confirm,
        // true = مشرف عام (Super Admin)، false = مشرف عادي
        is_super_admin: form.is_super_admin,
      })
    } catch (err) {
      setErrors({ email: err.message })
      setBusy(false)
    }
  }

  const field = (id, label, key, props = {}) => (
    <div>
      <label htmlFor={id} className="qt-adm-label">
        {label}
      </label>
      <input
        id={id}
        value={form[key]}
        onChange={set(key)}
        aria-invalid={!!errors[key]}
        className="qt-adm-input"
        style={errors[key] ? { borderColor: RED } : undefined}
        {...props}
      />
      {errors[key] && (
        <div role="alert" style={{ marginTop: 6, fontSize: 12, color: RED }}>
          {errors[key]}
        </div>
      )}
    </div>
  )

  return (
    <div
      className="qt-overlay is-blur"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="qt-adm-title"
        onSubmit={submit}
        noValidate
        className="qt-adm-modal"
      >
        <div className="qt-adm-head">
          <div className="qt-adm-head-icon">
            <Icon name="shield" size={22} />
          </div>
          <div className="min-w-0">
            <div id="qt-adm-title" style={{ fontSize: 17, fontWeight: 700, color: '#101828' }}>
              إنشاء مشرف جديد
            </div>
            <div style={{ marginTop: 2, fontSize: 12.5, color: '#99A1AF' }}>
              سيتمكن المشرف من الدخول بهذه البيانات فور الإنشاء
            </div>
          </div>
          <button
            type="button"
            aria-label="إغلاق"
            disabled={busy}
            onClick={onClose}
            className="qt-adm-close"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="qt-adm-body">
          {field('adm-name', 'الاسم', 'name', { placeholder: 'مثال: منى أحمد عبد الله', autoFocus: true })}
          <div className="qt-adm-two">
            {field('adm-email', 'البريد الإلكتروني', 'email', {
              type: 'email',
              dir: 'ltr',
              placeholder: 'name@qatrah.app',
              autoComplete: 'off',
            })}
            {field('adm-phone', 'الهاتف', 'phone', {
              dir: 'ltr',
              inputMode: 'tel',
              placeholder: '01012345678',
            })}
          </div>
          <div className="qt-adm-two">
            {field('adm-pass', 'كلمة المرور', 'password', {
              type: 'password',
              autoComplete: 'new-password',
            })}
            {field('adm-confirm', 'تأكيد كلمة المرور', 'confirm', {
              type: 'password',
              autoComplete: 'new-password',
            })}
          </div>
          <label className="qt-adm-check" htmlFor="adm-super">
            <input
              id="adm-super"
              type="checkbox"
              checked={form.is_super_admin}
              disabled={busy}
              onChange={(e) => setForm((f) => ({ ...f, is_super_admin: e.target.checked }))}
            />
            <span>
              <b>مشرف عام (Super Admin)</b>
              <small>صلاحيات كاملة، ويقدر يدير باقي المشرفين</small>
            </span>
          </label>
        </div>

        <div className="qt-adm-foot">
          <button type="button" disabled={busy} onClick={onClose} className="qt-adm-fbtn is-cancel">
            إلغاء
          </button>
          <button type="submit" disabled={busy} className="qt-adm-fbtn is-confirm">
            {busy ? 'جاري الإنشاء...' : 'إنشاء المشرف'}
          </button>
        </div>
      </form>
    </div>
  )
}

/* ---------- الصفحة ---------- */
export default function Admins() {
  const [admins, setAdmins] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [pending, setPending] = useState(null) // { kind, admin }
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let alive = true
    getAdmins()
      .then((d) => alive && setAdmins(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const counts = useMemo(() => {
    const list = admins ?? []
    return {
      total: list.length,
      active: list.filter((a) => a.status === 'active').length,
      disabled: list.filter((a) => a.status !== 'active').length,
    }
  }, [admins])

  const rows = useMemo(() => {
    if (!admins) return []
    const q = query.trim().toLowerCase()
    if (!q) return admins
    return admins.filter(
      (a) =>
        a.name.includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.phone.includes(q),
    )
  }, [admins, query])

  const handleCreate = async (payload) => {
    const created = await createAdmin(payload)
    // السيرفر ساعات مبيرجعش created_at في رد الإنشاء، فنستخدم تاريخ النهاردة
    if (created.created_at === '—') created.created_at = new Date().toISOString().slice(0, 10)
    setAdmins((list) => [...list, created])
    setCreateOpen(false)
    setToast({ text: 'تم إنشاء المشرف بنجاح' })
  }

  const confirmAction = async () => {
    if (!pending || busy) return
    const cfg = DIALOGS[pending.kind]
    const { id } = pending.admin
    setBusy(true)
    try {
      await cfg.run(id)
      setAdmins((list) =>
        pending.kind === 'delete'
          ? list.filter((a) => a.id !== id)
          : list.map((a) =>
              a.id === id ? { ...a, status: pending.kind === 'disable' ? 'disabled' : 'active' } : a,
            ),
      )
      setToast({ text: cfg.done })
    } catch (e) {
      setToast({ text: e.message, error: true })
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  const dialog = pending ? DIALOGS[pending.kind] : null

  return (
    <Layout title="إدارة المشرفين" query={query} onQuery={setQuery}>
      <style>{`
        .qt-adm-table { width: 100%; min-width: 980px; table-layout: fixed; border-collapse: collapse; }
        .qt-adm-table th {
          height: 44px; padding: 0 24px; text-align: start;
          font-size: 12px; font-weight: 600; color: #99A1AF; background: #FBFCFC;
        }
        .qt-adm-table td { padding: 14px 24px; vertical-align: middle; font-size: 14px; }
        .qt-adm-row { background: #FFFFFF; transition: background-color .2s ease; }
        .qt-adm-row + .qt-adm-row { border-top: 1px solid #F3F4F6; }
        .qt-adm-row:hover { background: #FAFAFB; }

        .qt-adm-new {
          display: inline-flex; align-items: center; gap: 8px;
          height: 46px; padding: 0 20px; border: 0; border-radius: 12px;
          background: ${RED}; color: #FFFFFF; font-size: 14px; font-weight: 600; cursor: pointer;
          box-shadow: 0 4px 12px #E7000B40;
          transition: background-color .15s ease, transform .1s ease, box-shadow .15s ease;
        }
        .qt-adm-new:hover { background: #C70009; }
        .qt-adm-new:active { transform: scale(0.97); box-shadow: none; }
        .qt-adm-new:focus-visible { outline: 2px solid ${DARK}; outline-offset: 2px; }

        .qt-adm-act {
          height: 34px; padding: 0 16px; border: 1px solid transparent; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap;
          transition: filter .15s ease, transform .1s ease;
        }
        .qt-adm-act:hover { filter: brightness(.95); }
        .qt-adm-act:active { transform: scale(0.96); }
        .qt-adm-act:focus-visible { outline: 2px solid ${DARK}; outline-offset: 2px; }
        .qt-adm-act.is-disable { background: #FFF7ED; border-color: #FFEDD4; color: #C2410C; }
        .qt-adm-act.is-enable { background: #F0FDF4; border-color: #DCFCE7; color: #008236; }
        .qt-adm-act.is-delete { background: ${RED}; color: #FFFFFF; }

        /* ---- نافذة إنشاء مشرف ---- */
        .qt-adm-modal {
          width: min(560px, 100%); max-height: calc(100vh - 32px); overflow-y: auto;
          border-radius: 16px; background: #FFFFFF;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, .25);
        }
        .qt-adm-head { display: flex; align-items: center; gap: 14px; padding: 20px 24px; border-bottom: 1px solid #F3F4F6; }
        .qt-adm-head-icon {
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
          width: 48px; height: 48px; border-radius: 12px;
          background: #FEF2F2; border: 1px solid #FFE2E2; color: ${RED};
        }
        .qt-adm-close {
          display: flex; align-items: center; justify-content: center;
          margin-inline-start: auto; width: 32px; height: 32px; border: 0; border-radius: 8px;
          background: transparent; color: #99A1AF; cursor: pointer; transition: background-color .15s ease, color .15s ease;
        }
        .qt-adm-close:hover { background: #F3F4F6; color: #4A5565; }
        .qt-adm-body { display: flex; flex-direction: column; gap: 18px; padding: 24px; }
        .qt-adm-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .qt-adm-check {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 14px;
          border: 1px solid #E5E7EB;
          border-radius: 12px;
          background: #F9FAFB;
          cursor: pointer;
          font-size: 13px;
          color: #364153;
        }
        .qt-adm-check input { width: 18px; height: 18px; margin-top: 2px; accent-color: ${RED}; cursor: pointer; flex-shrink: 0; }
        .qt-adm-check span { display: flex; flex-direction: column; gap: 2px; }
        .qt-adm-check small { color: #99A1AF; font-size: 12px; }
        .qt-adm-label { display: block; margin-bottom: 8px; font-size: 13px; font-weight: 600; color: #364153; }
        .qt-adm-input {
          width: 100%; height: 46px; padding: 0 14px; border-radius: 10px;
          border: 1px solid #E5E7EB; background: #FFFFFF; color: #101828;
          font-size: 13px; text-align: right; outline: 0;
          transition: border-color .15s ease, box-shadow .15s ease;
        }
        .qt-adm-input::placeholder { color: #99A1AF; }
        .qt-adm-input:focus { border-color: ${RED}; box-shadow: 0 0 0 3px #E7000B26; }
        .qt-adm-foot { display: flex; gap: 12px; padding: 18px 24px; border-top: 1px solid #F3F4F6; background: #F9FAFB; }
        .qt-adm-fbtn {
          flex: 1; height: 46px; border-radius: 10px; font-size: 14px; font-weight: 600; cursor: pointer;
          transition: filter .15s ease, transform .1s ease, opacity .15s ease, background-color .15s ease;
        }
        .qt-adm-fbtn:disabled { opacity: .6; cursor: default; }
        .qt-adm-fbtn:active:not(:disabled) { transform: scale(0.97); }
        .qt-adm-fbtn.is-confirm { border: 0; background: ${RED}; color: #FFFFFF; }
        .qt-adm-fbtn.is-confirm:hover:not(:disabled) { filter: brightness(.93); }
        .qt-adm-fbtn.is-cancel { border: 1px solid #E5E7EB; background: #FFFFFF; color: #364153; }
        .qt-adm-fbtn.is-cancel:hover:not(:disabled) { background: #F9FAFB; }
        @media (max-width: 560px) { .qt-adm-two { grid-template-columns: 1fr; } }
      `}</style>

      {/* الملخص + زر الإنشاء */}
      <div className="flex flex-wrap items-center justify-between" style={{ gap: 12, marginBottom: 24 }}>
        <div className="flex items-center" style={{ gap: 10, fontSize: 14, color: '#6A7282' }}>
          <span>
            <b style={{ color: '#101828' }}>{counts.total}</b> مشرف
          </span>
          <Dot />
          <span>
            <b style={{ color: '#00A63E' }}>{counts.active}</b> مفعّل
          </span>
          <Dot />
          <span>
            <b style={{ color: '#4A5565' }}>{counts.disabled}</b> معطّل
          </span>
        </div>
        <button type="button" className="qt-adm-new" onClick={() => setCreateOpen(true)}>
          <Icon name="plus" size={18} strokeWidth={2.2} />
          <span>إنشاء مشرف جديد</span>
        </button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {error ? (
          <div className="py-16 text-center text-xl" style={{ color: RED }}>
            {error}
          </div>
        ) : !admins ? (
          <div className="py-16 text-center text-xl" style={{ color: '#99A1AF' }}>
            جاري التحميل...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="qt-adm-table">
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
                    <td colSpan={COLUMNS.length} className="py-12 text-center text-lg text-slate-400">
                      لا يوجد مشرفين مطابقين
                    </td>
                  </tr>
                ) : (
                  rows.map((a) => {
                    const off = a.status !== 'active'
                    return (
                      <tr key={a.id} className="qt-adm-row">
                        <td>
                          <div className="flex items-center" style={{ gap: 12 }}>
                            <div
                              className="flex shrink-0 items-center justify-center rounded-full text-[19px] font-bold"
                              style={{
                                width: 40,
                                height: 40,
                                background: off ? '#E5E7EB' : RED,
                                color: off ? '#99A1AF' : '#FFFFFF',
                              }}
                            >
                              {initialOf(a.name)}
                            </div>
                            <div className="flex min-w-0 flex-col" style={{ gap: 2 }}>
                              <span
                                className="min-w-0 truncate"
                                style={{ fontSize: 17, color: off ? '#99A1AF' : '#101828' }}
                              >
                                {a.name}
                              </span>
                              {a.is_super_admin && (
                                <span style={{ fontSize: 16, fontWeight: 600, color:'#B42318' }}>مشرف عام</span>
                              )}
                            </div>
                            {a.is_self && (
                              <span
                                className="shrink-0"
                                style={{
                                  padding: '2px 10px',
                                  borderRadius: 999,
                                  background: '#FEF2F2',
                                  color: RED,
                                  fontSize: 15,
                                  fontWeight: 600,
                                }}
                              >
                                أنت
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span dir="ltr" className="inline-block" style={{ color: '#4A5565' , fontSize: 18 }}>
                            {a.email}
                          </span>
                        </td>
                        <td>
                          <span
                            dir="ltr"
                            className="inline-block"
                            style={{
                              color: '#4A5565',
                              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                              fontSize: 19,
                            }}
                          >
                            {a.phone}
                          </span>
                        </td>
                        <td>
                          <StatusPill status={a.status} />
                        </td>
                        <td>
                          <span dir="ltr" className="inline-block" style={{ color: '#6A7282' , fontSize: 17 }}>
                            {a.created_at}
                          </span>
                        </td>
                        <td>
                          {a.is_self ? (
                            <span style={{ color: '#D1D5DC' , fontSize: 17}}>—</span>
                          ) : (
                            <div className="flex items-center" style={{ gap: 8 }}>
                              {off ? (
                                <button
                                  type="button"
                                  className="qt-adm-act is-enable text-[17px]"
                                  onClick={() => setPending({ kind: 'enable', admin: a })}
                                >
                                  تفعيل
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="qt-adm-act is-disable text-[17px]"
                                  onClick={() => setPending({ kind: 'disable', admin: a })}
                                >
                                  تعطيل
                                </button>
                              )}
                              <button
                                type="button"
                                className="qt-adm-act is-delete"
                                onClick={() => setPending({ kind: 'delete', admin: a })}
                              >
                                حذف
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {createOpen && <CreateModal onClose={() => setCreateOpen(false)} onCreate={handleCreate} />}

      {pending && (
        <ConfirmDialog
          icon={dialog.icon}
          color={dialog.color}
          soft={dialog.soft}
          title={dialog.title}
          text={dialog.text(pending.admin)}
          confirmLabel={dialog.confirmLabel}
          busy={busy}
          onConfirm={confirmAction}
          onClose={() => setPending(null)}
        />
      )}

      <Toast toast={toast} />
    </Layout>
  )
}