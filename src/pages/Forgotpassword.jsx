/* cspell:disable */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import logo from '../assets/logo.png'
import { Icon } from '../components/Layout'
import Toast from '../components/Toast'

const RED = '#E7000B'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTP_LENGTH = 6
const RESEND_SECONDS = 60
const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://patchier-reece-ungnarled.ngrok-free.dev')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

async function passwordRequest(path, body) {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true',
    },
    body: JSON.stringify(body),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const errors = result?.errors ? Object.values(result.errors).flat().join(' ') : ''
    throw new Error(errors || result?.message || 'تعذر تنفيذ الطلب')
  }
  return result
}

const requestPasswordReset = ({ email }) => passwordRequest('/auth/forgot-password', { email })
const resetPassword = ({ email, otp, password, password_confirmation }) =>
  passwordRequest('/auth/reset-password', { email, otp, password, password_confirmation })

/* ---------- عناصر صغيرة ---------- */
function MailIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  )
}

function ErrorBox({ text }) {
  if (!text) return null
  return (
    <div
      role="alert"
      className="flex items-center"
      style={{
        gap: 8,
        minHeight: 42,
        marginBottom: 14,
        padding: '8px 12px',
        borderRadius: 12,
        fontSize: 13,
        color: RED,
        background: '#E7000B0D',
        border: '1px solid #E7000B26',
      }}
    >
      <Icon name="alert" size={16} />
      <span>{text}</span>
    </div>
  )
}

// رأس الكارت: أيقونة + عنوان + وصف (+ إيميل اختياري)
function CardHead({ icon, tone = 'red', title, text, email }) {
  const green = tone === 'green'
  return (
    <div className="text-center" style={{ marginBottom: 22 }}>
      <div
        className="flex items-center justify-center"
        style={{
          width: 50,
          height: 50,
          margin: '0 auto 16px',
          borderRadius: 14,
          background: green ? '#F0FDF4' : '#FEF2F2',
          border: `1px solid ${green ? '#DCFCE7' : '#FFE2E2'}`,
          color: green ? '#00A63E' : RED,
        }}
      >
        <Icon name={icon} size={18} />
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: '#101828' }}>{title}</div>
      <div style={{ marginTop: 8, fontSize: 13, lineHeight: 1.7, color: '#99A1AF' }}>{text}</div>
      {email && (
        <div dir="ltr" style={{ marginTop: 2, fontSize: 13, fontWeight: 700, color: '#364153' }}>
          {email}
        </div>
      )}
    </div>
  )
}

/* ---------- الخطوة 1: الإيميل ---------- */
function EmailStep({ initial, onDone }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!EMAIL_RE.test(email.trim())) {
      setError('أدخل بريداً إلكترونياً صحيحاً')
      return
    }
    setBusy(true)
    try {
      await requestPasswordReset({ email: email.trim() })
      onDone(email.trim())
    } catch (err) {
      setError(err.message || 'تعذر إرسال الرمز، حاول مرة أخرى')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <CardHead
        icon="lock"
        title="نسيت كلمة المرور؟"
        text="أدخل بريدك المسجّل وسنرسل لك رمز تحقق مكوّن من 6 أرقام."
      />
      <label htmlFor="fp-email" className="qt-fp-label">
        البريد الإلكتروني
      </label>
      <div className="relative" style={{ marginBottom: 14 }}>
        <span className="qt-fp-icon">
          <MailIcon />
        </span>
        <input
          id="fp-email"
          type="email"
          dir="ltr"
          autoFocus
          autoComplete="email"
          placeholder="admin@qatrah.app"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setError('')
          }}
          className="qt-fp-input"
          style={error ? { borderColor: RED } : undefined}
        />
      </div>
      <ErrorBox text={error} />
      <button type="submit" disabled={busy} className="qt-fp-btn">
        {busy ? 'جاري الإرسال...' : 'إرسال رمز التحقق'}
      </button>
      <button type="button" className="qt-fp-link" onClick={() => navigate('/')}>
        العودة لتسجيل الدخول
      </button>
    </form>
  )
}

/* ---------- الخطوة 2: رمز التحقق ---------- */
function Drop({ value, index, error, inputRef, onChange, onKeyDown, onPaste, onFocus }) {
  return (
    <div className={`qt-fp-drop ${value ? 'is-filled' : ''} ${error ? 'is-error' : ''}`}>
      <svg viewBox="0 0 46 56" aria-hidden="true">
        <path d="M23 2C23 2 5 23 5 37a18 18 0 0 0 36 0C41 23 23 2 23 2z" />
      </svg>
      <input
        ref={inputRef}
        value={value}
        inputMode="numeric"
        autoComplete={index === 0 ? 'one-time-code' : 'off'}
        maxLength={1}
        autoFocus={index === 0}
        aria-label={`الرقم ${index + 1}`}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onFocus={onFocus}
      />
    </div>
  )
}

function OtpStep({ email, onVerified, onChangeEmail, notify }) {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''))
  const [error, setError] = useState('')
  const [seconds, setSeconds] = useState(RESEND_SECONDS)
  const [shake, setShake] = useState(0)
  const refs = useRef([])

  useEffect(() => {
    if (seconds <= 0) return undefined
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [seconds])

  const focusAt = (i) => refs.current[i]?.focus()

  const setAt = (i, v) =>
    setDigits((d) => {
      const next = [...d]
      next[i] = v
      return next
    })

  const handleChange = (i) => (e) => {
    const v = e.target.value.replace(/\D/g, '').slice(-1)
    setAt(i, v)
    setError('')
    if (v && i < OTP_LENGTH - 1) focusAt(i + 1)
  }

  const handleKeyDown = (i) => (e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault()
      setAt(i - 1, '')
      focusAt(i - 1)
    } else if (e.key === 'ArrowLeft' && i > 0) {
      focusAt(i - 1)
    } else if (e.key === 'ArrowRight' && i < OTP_LENGTH - 1) {
      focusAt(i + 1)
    }
  }

  const handlePaste = (e) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!text) return
    e.preventDefault()
    setDigits(Array.from({ length: OTP_LENGTH }, (_, i) => text[i] ?? ''))
    setError('')
    focusAt(Math.min(text.length, OTP_LENGTH - 1))
  }

  const fail = (msg) => {
    setError(msg)
    setShake((n) => n + 1)
  }

  const submit = async (e) => {
    e.preventDefault()
    const code = digits.join('')
    if (code.length < OTP_LENGTH) {
      fail('أدخل الرمز المكوّن من 6 أرقام')
      focusAt(Math.max(0, digits.findIndex((d) => !d)))
      return
    }
    onVerified({ code })
  }

  const resend = async () => {
    try {
      await requestPasswordReset({ email })
      setSeconds(RESEND_SECONDS)
      setDigits(Array(OTP_LENGTH).fill(''))
      setError('')
      focusAt(0)
      notify({ text: 'تم إرسال رمز جديد إلى بريدك' })
    } catch (err) {
      notify({ text: err.message || 'تعذر إعادة الإرسال', error: true })
    }
  }

  const mm = Math.floor(seconds / 60)
  const ss = String(seconds % 60).padStart(2, '0')

  return (
    <form onSubmit={submit} noValidate>
      <CardHead
        icon="shield"
        title="أدخل رمز التحقق"
        text="أرسلنا رمزاً مكوّناً من 6 أرقام إلى"
        email={email}
      />

      <div
        key={shake}
        dir="ltr"
        className={`flex justify-center ${shake ? 'qt-fp-shake' : ''}`}
        style={{ gap: 6, marginBottom: error ? 12 : 22 }}
      >
        {digits.map((d, i) => (
          <Drop
            key={i}
            index={i}
            value={d}
            error={!!error}
            inputRef={(el) => (refs.current[i] = el)}
            onChange={handleChange(i)}
            onKeyDown={handleKeyDown(i)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>

      {error && (
        <div role="alert" className="text-center" style={{ marginBottom: 14, fontSize: 13, color: RED }}>
          {error}
        </div>
      )}

      <button type="submit" className="qt-fp-btn">
        متابعة
      </button>

      <div className="text-center" style={{ marginTop: 18, fontSize: 13, color: '#99A1AF' }}>
        {seconds > 0 ? (
          <span>
            يمكنك إعادة الإرسال بعد{' '}
            <b dir="ltr" style={{ display: 'inline-block', color: '#364153' }}>
              {mm}:{ss}
            </b>
          </span>
        ) : (
          <button type="button" className="qt-fp-resend" onClick={resend}>
            إعادة إرسال الرمز
          </button>
        )}
      </div>

      <button type="button" className="qt-fp-link" style={{ marginTop: 10 }} onClick={onChangeEmail}>
        تغيير البريد الإلكتروني
      </button>

    </form>
  )
}

/* ---------- الخطوة 3: كلمة المرور الجديدة ---------- */
function Rule({ ok, children }) {
  return (
    <div
      className="flex items-center"
      style={{ gap: 8, fontSize: 12, color: ok ? '#008236' : '#99A1AF', transition: 'color .15s ease' }}
    >
      <span
        className="flex items-center justify-center"
        style={{
          width: 14,
          height: 14,
          borderRadius: 999,
          background: ok ? '#00C950' : '#F3F4F6',
          color: '#FFFFFF',
          transition: 'background-color .15s ease',
        }}
      >
        {ok && <Icon name="check" size={9} strokeWidth={3.2} />}
      </span>
      <span>{children}</span>
    </div>
  )
}

function PasswordStep({ email, proof, onDone }) {
  const [pass, setPass] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const okLen = pass.length >= 8
  const okMix = /[A-Za-z؀-ۿ]/.test(pass) && /\d/.test(pass)
  const okMatch = confirm.length > 0 && confirm === pass
  const ready = okLen && okMix && okMatch

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!ready) {
      setError('استوفِ كل شروط كلمة المرور أولاً')
      return
    }
    setBusy(true)
    try {
      await resetPassword({
        email,
        otp: proof.code,
        password: pass,
        password_confirmation: confirm,
      })
      onDone()
    } catch (err) {
      setError(err.message || 'تعذر تغيير كلمة المرور')
      setBusy(false)
    }
  }

  const type = show ? 'text' : 'password'

  return (
    <form onSubmit={submit} noValidate>
      <CardHead
        icon="lock"
        tone="green"
        title="كلمة مرور جديدة"
        text="اختر كلمة مرور جديدة للحساب"
        email={email}
      />

      <label htmlFor="fp-pass" className="qt-fp-label">
        كلمة المرور الجديدة
      </label>
      <div className="relative" style={{ marginBottom: 16 }}>
        <span className="qt-fp-icon">
          <Icon name="lock" size={16} />
        </span>
        <input
          id="fp-pass"
          type={type}
          autoFocus
          autoComplete="new-password"
          value={pass}
          onChange={(e) => {
            setPass(e.target.value)
            setError('')
          }}
          className="qt-fp-input"
          style={{ paddingLeft: 64 }}
        />
        <button type="button" className="qt-fp-toggle" onClick={() => setShow((v) => !v)}>
          {show ? 'إخفاء' : 'إظهار'}
        </button>
      </div>

      <label htmlFor="fp-confirm" className="qt-fp-label">
        تأكيد كلمة المرور
      </label>
      <div className="relative" style={{ marginBottom: 14 }}>
        <span className="qt-fp-icon">
          <Icon name="lock" size={16} />
        </span>
        <input
          id="fp-confirm"
          type={type}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value)
            setError('')
          }}
          className="qt-fp-input"
        />
      </div>

      <div className="flex flex-col" style={{ gap: 6, marginBottom: 18 }}>
        <Rule ok={okLen}>8 أحرف على الأقل</Rule>
        <Rule ok={okMix}>تحتوي على حروف وأرقام</Rule>
        <Rule ok={okMatch}>التأكيد مطابق</Rule>
      </div>

      <ErrorBox text={error} />
      <button type="submit" disabled={busy} className="qt-fp-btn">
        {busy ? 'جاري الحفظ...' : 'تغيير كلمة المرور'}
      </button>
    </form>
  )
}

/* ---------- الصفحة ---------- */
export default function ForgotPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState('email') // email | otp | password
  const [email, setEmail] = useState('')
  const [proof, setProof] = useState(null) // { code }
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center"
      dir="rtl"
      style={{
        padding: '32px 16px',
        backgroundColor: '#0F0606',
        backgroundImage: `
          radial-gradient(circle at 0% 0%, #E7000B40 0%, transparent 35%),
          radial-gradient(circle at 100% 100%, #E7000B40 0%, transparent 35%)
        `,
      }}
    >
      <style>{`
        .qt-fp-card {
          width: min(394px, 100%);
          padding: 28px;
          border-radius: 16px;
          background: #FFFFFF;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, .5);
          animation: qt-fp-in .25s ease;
        }
        @keyframes qt-fp-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }

        .qt-fp-label { display: block; margin-bottom: 8px; font-size: 13px; font-weight: 600; color: #364153; }
        .qt-fp-input {
          width: 100%; height: 42px; padding: 0 42px 0 14px; border-radius: 12px;
          border: 1px solid #E5E7EB; background: #FFFFFF; color: #101828;
          font-size: 13px; text-align: right; outline: 0;
          transition: border-color .15s ease, box-shadow .15s ease;
        }
        .qt-fp-input::placeholder { color: #99A1AF; }
        .qt-fp-input:focus { border-color: ${RED}; box-shadow: 0 0 0 3px #E7000B26; }
        .qt-fp-icon {
          position: absolute; top: 50%; right: 14px; transform: translateY(-50%);
          display: flex; color: #99A1AF; pointer-events: none;
        }
        .qt-fp-toggle {
          position: absolute; top: 50%; left: 14px; transform: translateY(-50%);
          border: 0; background: transparent; padding: 0; font-size: 12px; color: #99A1AF; cursor: pointer;
          transition: color .15s ease;
        }
        .qt-fp-toggle:hover { color: ${RED}; }

        .qt-fp-btn {
          width: 100%; height: 44px; border: 0; border-radius: 12px;
          background: ${RED}; color: #FFFFFF; font-size: 14px; font-weight: 600; cursor: pointer;
          transition: background-color .15s ease, transform .1s ease, box-shadow .15s ease, opacity .15s ease;
        }
        .qt-fp-btn:hover:not(:disabled) { background: #C70009; box-shadow: 0 6px 16px #E7000B40; }
        .qt-fp-btn:active:not(:disabled) { background: #A80008; transform: scale(0.97); box-shadow: none; }
        .qt-fp-btn:disabled { opacity: .65; cursor: default; }
        .qt-fp-btn:focus-visible { outline: 2px solid #111827; outline-offset: 2px; }

        .qt-fp-link {
          display: block; width: 100%; margin-top: 16px; padding: 0; border: 0; background: transparent;
          font-size: 13px; color: #99A1AF; text-align: center; cursor: pointer; transition: color .15s ease;
        }
        .qt-fp-link:hover { color: #4A5565; }
        .qt-fp-resend { border: 0; background: transparent; padding: 0; font-size: 13px; font-weight: 600; color: ${RED}; cursor: pointer; }
        .qt-fp-resend:hover { text-decoration: underline; }

        /* ---- خانات الرمز على شكل قطرة ---- */
        .qt-fp-drop { position: relative; width: 46px; height: 56px; }
        .qt-fp-drop svg { position: absolute; inset: 0; width: 100%; height: 100%; }
        .qt-fp-drop path { fill: #9CA3AF; transition: fill .15s ease; }
        .qt-fp-drop:focus-within path { fill: #6A7282; }
        .qt-fp-drop.is-filled path { fill: ${RED}; }
        .qt-fp-drop.is-filled:focus-within path { fill: #C70009; }
        .qt-fp-drop.is-error path { fill: #F87171; }
        .qt-fp-drop input {
          position: absolute; left: 0; right: 0; bottom: 6px; height: 34px; width: 100%;
          border: 0; background: transparent; outline: 0; padding: 0;
          text-align: center; font-size: 20px; font-weight: 700; color: #FFFFFF; caret-color: #FFFFFF;
        }
        .qt-fp-shake { animation: qt-fp-shake .35s ease; }
        @keyframes qt-fp-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); } 40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); } 80% { transform: translateX(4px); }
        }
      `}</style>

      {/* اللوجو */}
      <div className="flex items-center" style={{ gap: 8, marginBottom: 18 }}>
        <div
          className="flex items-center justify-center"
          style={{ width: 32, height: 32, borderRadius: 999, background: '#FFFFFF' }}
        >
          <img src={logo} alt="" style={{ height: 22 }} />
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, color: '#FFFFFF' }}>قطرة</div>
      </div>

      <div key={step} className="qt-fp-card">
        {step === 'email' && (
          <EmailStep
            initial={email}
            onDone={(value) => {
              setEmail(value)
              setStep('otp')
            }}
          />
        )}
        {step === 'otp' && (
          <OtpStep
            email={email}
            notify={setToast}
            onChangeEmail={() => setStep('email')}
            onVerified={(p) => {
              setProof(p)
              setStep('password')
            }}
          />
        )}
        {step === 'password' && (
          <PasswordStep
            email={email}
            proof={proof}
            onDone={() => navigate('/', { replace: true, state: { passwordReset: true } })}
          />
        )}
      </div>

      <Toast toast={toast} />
    </div>
  )
}