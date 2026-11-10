/* cspell:disable */
import { useEffect, useState } from 'react'
import Layout, { Icon, RED, DARK, initialOf } from '../components/Layout'
import Toast from '../components/Toast'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://patchier-reece-ungnarled.ngrok-free.dev')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

async function profileRequest(path, method = 'GET', body) {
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
    throw new Error(errors || result?.message || 'تعذر تنفيذ طلب الملف الشخصي')
  }
  return result?.data ?? result
}

// سوبر أدمن؟ (حقل is_super_admin أو role = super_admin)
const truthy = (v) => v === true || v === 1 || v === '1' || v === 'true'
const isSuperAdmin = (profile) =>
  truthy(profile?.is_super_admin) ||
  truthy(profile?.super_admin) ||
  truthy(profile?.isSuperAdmin) ||
  String(profile?.role ?? '').toLowerCase().replace(/[\s-]/g, '_') === 'super_admin'

async function getProfile() {
  const result = await profileRequest('/admin/profile')
  const profile = result?.admin ?? result?.profile ?? result
  if (!profile || !profile.name || !profile.email) {
    throw new Error('استجابة الملف الشخصي لا تحتوي على اسم المشرف وبريده الإلكتروني')
  }
  const normalized = {
    ...profile,
    phone: profile.phone ?? '',
    isSuper: isSuperAdmin(profile),
  }
  localStorage.setItem('admin', JSON.stringify({ name: normalized.name, email: normalized.email }))
  return normalized
}

// GET /api/admin/profile/permissions
// بيقبل: مصفوفة نصوص، أو مصفوفة كائنات (label/name)، أو كائن { صلاحية: true/false }
async function getPermissions() {
  const result = await profileRequest('/admin/profile/permissions')
  const data = result?.permissions ?? result?.data ?? result
  let list
  if (Array.isArray(data)) {
    list = data
  } else if (data && typeof data === 'object') {
    list = Object.entries(data)
      .filter(([, v]) => v === true || v === 1 || v === '1')
      .map(([k]) => k)
  } else {
    console.warn('[Qatrah] رد الصلاحيات غير متوقع:', result)
    throw new Error('صيغة الصلاحيات غير متوقعة من الخادم')
  }
  return list
    .map((p) => (typeof p === 'string' ? p : p?.label ?? p?.name_ar ?? p?.title ?? p?.name ?? p?.permission))
    .filter(Boolean)
    .map(String)
}

async function updateProfile({ name, email, phone }) {
  const result = await profileRequest('/admin/profile', 'PUT', { name, email, phone })
  const profile = result?.admin ?? result?.profile ?? result
  const saved = {
    ...profile,
    name: profile?.name ?? name,
    email: profile?.email ?? email,
    phone: profile?.phone ?? phone,
  }
  localStorage.setItem('admin', JSON.stringify({ name: saved.name, email: saved.email }))
  return saved
}

const changePassword = ({ current_password, password, password_confirmation }) =>
  profileRequest('/auth/change-password', 'POST', {
    current_password,
    new_password: password,
    new_password_confirmation: password_confirmation,
  })

/* ---------- عناصر صغيرة مشتركة في الصفحة ---------- */
function Card({ children, className = '' }) {
  return (
    <section
      className={`qt-pf-card ${className}`}
      style={{
        borderRadius: 16,
        background: '#FFFFFF',
        border: '1px solid #F3F4F6',
        boxShadow: '0 1px 3px rgba(16, 24, 40, .06)',
        overflow: 'hidden',
      }}
    >
      {children}
    </section>
  )
}

function CardHead({ icon, title }) {
  return (
    <div
      className="flex items-center"
      style={{ gap: 8, padding: '18px 24px', borderBottom: '1px solid #F3F4F6' }}
    >
      {icon && (
        <span style={{ color: '#99A1AF', display: 'flex' }}>
          <Icon name={icon} size={16} />
        </span>
      )}
      <div style={{ fontSize: 15, fontWeight: 700, color: '#101828' }}>{title}</div>
    </div>
  )
}

function Field({ id, label, error, children }) {
  return (
    <div>
      <label
        htmlFor={id}
        style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: '#364153' }}
      >
        {label}
      </label>
      {children}
      {error && (
        <div role="alert" style={{ marginTop: 6, fontSize: 12, color: RED }}>
          {error}
        </div>
      )}
    </div>
  )
}

// ltr = true للبريد ورقم الهاتف (المحتوى LTR لكن بيتحاذى يمين زي التصميم)
function Input({ id, value, onChange, type = 'text', ltr = false, invalid = false, ...rest }) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      dir={ltr ? 'ltr' : 'rtl'}
      aria-invalid={invalid}
      className="qt-pf-input"
      style={invalid ? { borderColor: RED } : undefined}
      {...rest}
    />
  )
}

/* ---------- كارت الهيدر (البانر + الأفاتار) ---------- */
function HeaderCard({ profile }) {
  return (
    <Card>
      <div
        style={{
          height: 100,
          background:
            'linear-gradient(90deg, #120404 0%, #3B0709 35%, #B3151B 75%, #DC2626 100%)',
        }}
      />
      <div
        className="flex items-end"
        style={{ gap: 16, padding: '0 24px 20px', marginTop: -40 }}
      >
        <div
          className="flex shrink-0 items-center justify-center text-white"
          style={{
            width: 80,
            height: 80,
            borderRadius: 18,
            background: RED,
            border: '4px solid #FFFFFF',
            fontSize: 32,
            fontWeight: 700,
            boxShadow: '0 4px 12px rgba(16, 24, 40, .18)',
          }}
        >
          {initialOf(profile.name) || profile.initial}
        </div>
        <div className="min-w-0" style={{ paddingBottom: 2 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#101828', lineHeight: 1.4 }}>
            {profile.name}
          </div>
          <div dir="ltr" style={{ fontSize: 13, color: '#99A1AF', textAlign: 'right' }}>
            {profile.email}
          </div>
        </div>
        <div
          className="flex items-center whitespace-nowrap"
          style={{
            marginInlineStart: 'auto',
            marginBottom: 6,
            gap: 6,
            padding: '6px 12px',
            borderRadius: 999,
            background: profile.isSuper ? '#FFFBEB' : '#F0FDF4',
            border: `1px solid ${profile.isSuper ? '#FEE685' : '#B9F8CF'}`,
            color: profile.isSuper ? '#B45309' : '#008236',
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          <Icon name="shield" size={15} />
          <span>{profile.isSuper ? 'مشرف عام (Super Admin)' : 'مشرف'}</span>
        </div>
      </div>
    </Card>
  )
}

/* ---------- البيانات الشخصية ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^\+?\d{10,15}$/

function PersonalCard({ profile, onSaved, notify }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const base = { name: profile.name, email: profile.email, phone: profile.phone }
  const dirty = Object.keys(base).some((k) => form[k] !== base[k])

  // أول ما البيانات توصل (أو تتحفظ) الفورم بيتظبط على آخر نسخة محفوظة
  useEffect(() => {
    setForm({ name: profile.name, email: profile.email, phone: profile.phone })
    setErrors({})
  }, [profile])

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'الاسم مطلوب'
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'أدخل بريداً إلكترونياً صحيحاً'
    if (!PHONE_RE.test(form.phone.replace(/\s/g, ''))) e.phone = 'أدخل رقم هاتف صحيح'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const save = async () => {
    if (!dirty || busy || !validate()) return
    setBusy(true)
    try {
      const saved = await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\s/g, ''),
      })
      onSaved({ ...profile, ...saved })
      // يحدّث الاسم والأفاتار في السايد بار والشريط العلوي
      window.dispatchEvent(
        new CustomEvent('qt-profile-saved', { detail: { name: saved.name, email: saved.email } }),
      )
      notify({ text: 'تم حفظ التغييرات بنجاح' })
    } catch (err) {
      notify({ text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  const cancel = () => {
    setForm(base)
    setErrors({})
  }

  return (
    <Card>
      <CardHead title="البيانات الشخصية" />
      <div style={{ padding: 24 }}>
        <div style={{ marginBottom: 20 }}>
          <Field id="pf-name" label="الاسم الكامل" error={errors.name}>
            <Input id="pf-name" value={form.name} onChange={set('name')} invalid={!!errors.name} />
          </Field>
        </div>

        <div className="qt-pf-two" style={{ marginBottom: 24 }}>
          <Field id="pf-phone" label="رقم الهاتف" error={errors.phone}>
            <Input
              id="pf-phone"
              ltr
              inputMode="tel"
              value={form.phone}
              onChange={set('phone')}
              invalid={!!errors.phone}
            />
          </Field>
          <Field id="pf-email" label="البريد الإلكتروني" error={errors.email}>
            <Input
              id="pf-email"
              ltr
              type="email"
              value={form.email}
              onChange={set('email')}
              invalid={!!errors.email}
            />
          </Field>
        </div>

        {/* الزرارين على الشمال زي التصميم */}
        <div className="flex" style={{ gap: 10, justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="qt-pf-btn is-ghost"
            disabled={!dirty || busy}
            onClick={cancel}
          >
            تراجع
          </button>
          <button
            type="button"
            className="qt-pf-btn is-dark"
            disabled={!dirty || busy}
            onClick={save}
          >
            {busy ? 'جاري الحفظ...' : 'حفظ التغييرات'}
          </button>
        </div>
      </div>
    </Card>
  )
}

/* ---------- تغيير كلمة المرور ---------- */
function PasswordCard({ notify }) {
  const empty = { current: '', next: '', confirm: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (busy) return
    const e = {}
    if (!form.current) e.current = 'أدخل كلمة المرور الحالية'
    if (form.next.length < 6) e.next = 'يجب ألا تقل عن 6 أحرف'
    else if (form.next === form.current) e.next = 'يجب أن تختلف عن الحالية'
    if (form.confirm !== form.next) e.confirm = 'كلمتا المرور غير متطابقتين'
    setErrors(e)
    if (Object.keys(e).length) return

    setBusy(true)
    try {
      await changePassword({
        current_password: form.current,
        password: form.next,
        password_confirmation: form.confirm,
      })
      setForm(empty)
      notify({ text: 'تم تحديث كلمة المرور بنجاح' })
    } catch (err) {
      notify({ text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHead icon="lock" title="تغيير كلمة المرور" />
      <form onSubmit={submit} noValidate style={{ padding: 24 }}>
        <div style={{ marginBottom: 20 }}>
          <Field id="pw-current" label="كلمة المرور الحالية" error={errors.current}>
            <Input
              id="pw-current"
              type="password"
              autoComplete="current-password"
              value={form.current}
              onChange={set('current')}
              invalid={!!errors.current}
            />
          </Field>
        </div>

        <div className="qt-pf-two" style={{ marginBottom: 24 }}>
          <Field id="pw-new" label="كلمة المرور الجديدة" error={errors.next}>
            <Input
              id="pw-new"
              type="password"
              autoComplete="new-password"
              value={form.next}
              onChange={set('next')}
              invalid={!!errors.next}
            />
          </Field>
          <Field id="pw-confirm" label="تأكيد كلمة المرور" error={errors.confirm}>
            <Input
              id="pw-confirm"
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={set('confirm')}
              invalid={!!errors.confirm}
            />
          </Field>
        </div>

        <div className="flex" style={{ justifyContent: 'flex-end' }}>
          <button type="submit" className="qt-pf-btn is-dark" disabled={busy}>
            {busy ? 'جاري التحديث...' : 'تحديث كلمة المرور'}
          </button>
        </div>
      </form>
    </Card>
  )
}

/* ---------- الصلاحيات ---------- */
function PermissionsCard({ permissions, error, isSuper }) {
  return (
    <Card>
      <div style={{ padding: '20px 24px 8px' }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#101828' }}>الصلاحيات</div>
      </div>
      {error ? (
        <div style={{ padding: '16px 24px 24px', fontSize: 13, color: RED }}>{error}</div>
      ) : !permissions ? (
        <div style={{ padding: '16px 24px 24px', fontSize: 13, color: '#99A1AF' }}>جاري التحميل...</div>
      ) : permissions.length === 0 ? (
        <div style={{ padding: '16px 24px 24px', fontSize: 13, color: '#99A1AF' }}>
          {isSuper ? 'صلاحيات كاملة على النظام' : 'لا توجد صلاحيات ممنوحة'}
        </div>
      ) : (
        <ul style={{ margin: 0, padding: '0 24px 12px', listStyle: 'none' }}>
          {permissions.map((p, i) => (
            <li
              key={`${p}-${i}`}
              className="flex items-center"
              style={{
                gap: 10,
                height: 44,
                fontSize: 13,
                color: '#4A5565',
                borderBottom: i === permissions.length - 1 ? 0 : '1px solid #F3F4F6',
              }}
            >
              <span style={{ color: '#00C950', display: 'flex' }}>
                <Icon name="check" size={16} strokeWidth={2.2} />
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/* ---------- الصفحة ---------- */
export default function Profile() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [permissions, setPermissions] = useState(null)
  const [permError, setPermError] = useState('')

  useEffect(() => {
    let alive = true
    // الصلاحيات من endpoint منفصل، ولو فشل مايكسرش الصفحة كلها
    getPermissions()
      .then((d) => alive && setPermissions(d))
      .catch((err) => alive && setPermError(err.message))
    getProfile()
      .then((d) => alive && setProfile(d))
      .catch((err) => alive && setError(err.message))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <Layout title={profile?.name ?? 'الملف الشخصي'}>
      <style>{`
        .qt-pf-input {
          width: 100%;
          height: 44px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1px solid #E5E7EB;
          background: #FFFFFF;
          color: #101828;
          font-size: 13px;
          text-align: right;
          outline: 0;
          transition: border-color .15s ease, box-shadow .15s ease;
        }
        .qt-pf-input:focus { border-color: ${RED}; box-shadow: 0 0 0 3px #E7000B26; }

        .qt-pf-two { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }

        .qt-pf-btn {
          height: 40px;
          padding: 0 22px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color .15s ease, color .15s ease, transform .1s ease, opacity .15s ease;
        }
        .qt-pf-btn:active:not(:disabled) { transform: scale(0.97); }
        .qt-pf-btn:focus-visible { outline: 2px solid ${DARK}; outline-offset: 2px; }
        .qt-pf-btn.is-dark { border: 0; background: ${DARK}; color: #FFFFFF; }
        .qt-pf-btn.is-dark:hover:not(:disabled) { background: #1F2937; }
        .qt-pf-btn.is-dark:disabled { background: #E5E7EB; color: #99A1AF; cursor: default; }
        .qt-pf-btn.is-ghost { border: 1px solid #E5E7EB; background: #FFFFFF; color: #364153; }
        .qt-pf-btn.is-ghost:hover:not(:disabled) { background: #F9FAFB; }
        .qt-pf-btn.is-ghost:disabled { color: #D1D5DC; cursor: default; }

        .qt-pf-bottom { display: grid; grid-template-columns: 3fr 2fr; gap: 16px; align-items: start; }
        @media (max-width: 900px) {
          .qt-pf-bottom { grid-template-columns: 1fr; }
          .qt-pf-two { grid-template-columns: 1fr; }
        }
      `}</style>

      {error && (
        <div className="text-center" style={{ padding: 64, fontSize: 14, color: '#99A1AF' }}>
          تعذر تحميل البيانات: {error}
        </div>
      )}
      {!profile && !error && (
        <div className="text-center" style={{ padding: 64, fontSize: 14, color: '#99A1AF' }}>
          جاري التحميل...
        </div>
      )}

      {profile && (
        <div className="flex flex-col" style={{ gap: 16 }}>
          <HeaderCard profile={profile} />
          <PersonalCard profile={profile} onSaved={setProfile} notify={setToast} />
          <div className="qt-pf-bottom">
            <PasswordCard notify={setToast} />
            <PermissionsCard permissions={permissions} error={permError} isSuper={profile.isSuper} />
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </Layout>
  )
}