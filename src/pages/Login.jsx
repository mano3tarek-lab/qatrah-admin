/* cspell:disable */
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import Toast from '../components/Toast'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://patchier-reece-ungnarled.ngrok-free.dev')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

async function login({ email, password, remember }) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true',
    },
    body: JSON.stringify({ login: email, password, remember }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const errors = result?.errors ? Object.values(result.errors).flat().join(' ') : ''
    throw new Error(errors || result?.message || 'تعذر تسجيل الدخول')
  }
  const data = result?.data ?? result
  const token = data?.token ?? data?.access_token
  if (!token) throw new Error('استجابة تسجيل الدخول لا تحتوي على رمز الدخول')

  localStorage.removeItem('token')
  sessionStorage.removeItem('token')
  if (remember) localStorage.setItem('token', token)
  else sessionStorage.setItem('token', token)
  const admin = data.admin ?? data.user
  if (admin?.name && admin?.email) {
    localStorage.setItem('admin', JSON.stringify({ name: admin.name, email: admin.email }))
  }
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  // توست "تم تسجيل الخروج بنجاح" بيظهر لما المشرف يجي من زر تسجيل الخروج
  const [toast, setToast] = useState(
    location.state?.loggedOut
      ? { text: 'تم تسجيل الخروج بنجاح' }
      : location.state?.logoutError
        ? { text: `تم إنهاء الجلسة محلياً، لكن تعذر تسجيل الخروج من الخادم: ${location.state.logoutError}`, error: true }
      : location.state?.passwordReset
        ? { text: 'تم تغيير كلمة المرور بنجاح — سجّل الدخول بكلمة المرور الجديدة' }
        : null,
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState(null) // { field: 'email' | 'password', message }

  useEffect(() => {
    if (location.state?.loggedOut || location.state?.logoutError || location.state?.passwordReset) {
      // نمسح الـ state عشان التوست ميرجعش لو عملت refresh
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    const identifier = email.trim()
    const identifierOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier) || /^\+?\d{10,15}$/.test(identifier)
    if (!identifierOk) {
      setError({ field: 'email', message: 'أدخل بريداً إلكترونياً أو رقم هاتف صحيحاً' })
      return
    }

    if (password.length < 6) {
      setError({
        field: 'password',
        message: 'كلمة المرور يجب ألا تقل عن 6 أحرف',
      })
      return
    }

    setError(null)
    setBusy(true)
    try {
      await login({ email: email.trim(), password, remember })
      navigate('/dashboard', { state: { welcome: true } })
    } catch (err) {
      setError({ field: 'password', message: err.message })
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col-reverse lg:flex-row" dir="rtl">
      <style>{`
        .form-control.qt-input:focus {
          border-color: #E7000B;
          box-shadow: 0 0 0 3px #E7000B26;
          outline: 0;
        }

        .btn.qt-btn {
          background-color: #E7000B;
          border-color: #E7000B;
          color: #fff;
          cursor: pointer;
          transition: transform 0.1s ease, background-color 0.15s ease,
            box-shadow 0.15s ease;
        }
        .btn.qt-btn:hover,
        .btn.qt-btn:focus-visible {
          background-color: #C70009;
          border-color: #C70009;
          color: #fff;
          box-shadow: 0 6px 16px #E7000B40;
        }
        .btn.qt-btn:active {
          background-color: #A80008;
          border-color: #A80008;
          color: #fff;
          transform: scale(0.97);
          box-shadow: none;
        }
        .btn.qt-toggle {
          color: #99A1AF;
          transition: color 0.15s ease;
        }
        .btn.qt-toggle:hover,
        .btn.qt-toggle:focus-visible,
        .btn.qt-toggle:active {
          color: #E7000B;
        }
      `}</style>

      {/* ===== الفورم (يمين) ===== */}
      <div className="flex-1 bg-white flex items-center justify-center px-4 py-10">
        <div className="w-full" style={{ maxWidth: 384 }}>
            {/* اللوجو */}
          <div className="flex items-center gap-2 mb-12">
            <img src={logo} alt="قطرة" style={{ height: 40 }} />
            <div className="leading-tight">
              <div className="fw-bold fs-5 text-[#0f172a]">قطرة</div>
              <div className="text-[11px] text-slate-400">لوحة تحكم الإدارة</div>
            </div>
          </div>

          {/* العنوان */}
          <h1 className="fw-bolder text-[32px] text-[#0f172a] mb-2">
            تسجيل دخول المشرف
          </h1>
          <p className="text-slate-400 text-sm mb-8">
            أدخل بيانات حسابك للوصول إلى لوحة التحكم ومتابعة نشاط المنصة.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            {/* البريد أو الهاتف */}
            <div className="mb-4">
              <label htmlFor="email" className="form-label fw-semibold small">
                البريد الإلكتروني أو رقم الهاتف
              </label>
              <input
                id="email"
                type="text"
                autoComplete="username"
                className="form-control qt-input rounded-3"
                dir="rtl"
                style={{
                  height: 46,
                  textAlign: 'right',
                  ...(error?.field === 'email' && { borderColor: '#E7000B' }),
                }}
                placeholder="admin@qatrah.app أو 01012345678"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError(null)
                }}
              />
            </div>

            {/* كلمة المرور */}
            <div className="mb-3">
              <label htmlFor="password" className="form-label fw-semibold small">
                كلمة المرور
              </label>
              <div className="position-relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control qt-input rounded-3"
                  style={{
                    paddingLeft: 70,
                    height: 46,
                    ...(error?.field === 'password' && { borderColor: '#E7000B' }),
                  }}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError(null)
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="btn btn-link qt-toggle position-absolute top-50 translate-middle-y text-decoration-none small p-0"
                  style={{ left: 14 }}
                >
                  {showPassword ? 'إخفاء' : 'إظهار'}
                </button>
              </div>
            </div>

            {/* تذكرني / نسيت كلمة المرور */}
            <div className="d-flex align-items-center justify-content-between mb-4">
              <div className="form-check m-0">
                <input
                  id="remember"
                  type="checkbox"
                  className="form-check-input"
                  style={{
                    backgroundColor: remember ? '#E7000B' : undefined,
                    borderColor: remember ? '#E7000B' : undefined,
                  }}
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <label htmlFor="remember" className="form-check-label small text-slate-500">
                  تذكرني
                </label>
              </div>
              <a
                href="/forgot-password"
                onClick={(e) => {
                  e.preventDefault()
                  navigate('/forgot-password')
                }}
                className="small text-decoration-none"
                style={{ color: '#E7000B' }}
              >
                نسيت كلمة المرور؟
              </a>
            </div>

            {/* رسالة الخطأ */}
            {error && (
              <div
                role="alert"
                className="d-flex align-items-center gap-2 rounded-3 mb-3 px-3 small"
                style={{
                  height: 46,
                  color: '#E7000B',
                  backgroundColor: '#E7000B0D',
                  border: '1px solid #E7000B26',
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>{error.message}</span>
              </div>
            )}

            {/* زر الدخول */}
            <button
              type="submit"
              disabled={busy}
              className="btn qt-btn w-100 rounded-3 fw-semibold"
              style={{ height: 46 }}
            >
              {busy ? 'جاري الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>

          <p className="text-center text-slate-400 text-[11px] mt-5">
            الدخول مخصص للمشرفين المصرّح لهم فقط • جميع العمليات مسجّلة
          </p>
        </div>
      </div>

      {/* ===== اللوحة الداكنة (شمال) ===== */}
      <div
        className="relative flex-1 overflow-hidden text-white min-h-[320px]"
        style={{
          backgroundColor: '#0F0606',
          backgroundImage: `
            radial-gradient(circle at 0% 0%, #E7000B40 0%, transparent 45%),
            radial-gradient(circle at 80% 105%, #E7000B40 0%, transparent 40%)
          `,
        }}
      >
        {/* الشارة العلوية */}
        <div className="absolute top-10 right-12 flex items-center gap-2 text-[13px] text-white/60">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <span>حماية بالذكاء الاصطناعي على مدار الساعة</span>
        </div>

        {/* القطرة الباهتة (زي التصميم) */}
        <svg
          viewBox="0 0 100 134"
          aria-hidden="true"
          className="absolute top-[88px] right-[78px] hidden md:block"
          style={{ width: 139, height: 186 }}
        >
          <path
            d="M50 0C50 0 4 52 4 88a46 46 0 0 0 92 0C96 52 50 0 50 0z"
            fill="#E7000B"
            fillOpacity="0.2"
          />
        </svg>

        {/* النص السفلي */}
        <div className="absolute bottom-16 right-12 max-w-[300px]">
          <h2 className="fw-bolder text-[40px] leading-tight mb-3">
            كل قطرة دم
            <br />
            تبدأ بحساب موثوق.
          </h2>
          <p className="text-[13px] leading-relaxed text-white/50 m-0">
            راجع التنبيهات العاجلة، وتحقق من الهويات، واحمِ مجتمع المتبرعين من
            الاحتيال في مكان واحد.
          </p>
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}