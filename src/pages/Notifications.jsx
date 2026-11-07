/* cspell:disable */
import { useEffect, useState } from 'react'
import logo from '../assets/logo.png'
import Layout, { Icon, RED } from '../components/Layout'
import ConfirmDialog from '../components/ConfirmDialog'
import Toast from '../components/Toast'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://patchier-reece-ungnarled.ngrok-free.dev')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

async function sendBroadcast({ title, body, target_topic = 'all_users' }) {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  const response = await fetch(`${API_URL}/admin/broadcast`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ title, body, target_topic }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const errors = result?.errors ? Object.values(result.errors).flat().join(' ') : ''
    throw new Error(errors || result?.message || 'تعذر إرسال الإشعار')
  }
  return result
}

/* ---------- معاينة الإشعار (بتظهر أول ما تبدأ تكتب) ---------- */
function Preview({ title, body }) {
  return (
    <div>
      <div className="mb-[8px] text-xs font-semibold" style={{ color: '#99A1AF' }}>
        معاينة الإشعار
      </div>
      <div
        style={{
          padding: 16,
          borderRadius: 12,
          background: '#F9FAFB',
          border: '1px solid #F3F4F6',
        }}
      >
        <div
          className="bg-white"
          style={{
            padding: '14px 16px',
            borderRadius: 12,
            border: '1px solid #F3F4F6',
            boxShadow: '0 1px 3px rgba(16, 24, 40, .08)',
          }}
        >
          <div className="flex items-center gap-[8px] text-xs" style={{ color: '#6A7282' }}>
            <img src={logo} alt="" style={{ height: 22 }} />
            <span>قطرة • الآن</span>
          </div>
          {title.trim() && (
            <div className="mt-[10px] break-words text-sm font-bold" style={{ color: '#101828' }}>
              {title}
            </div>
          )}
          {body.trim() && (
            <div
              className="mt-[4px] whitespace-pre-wrap break-words text-[13px]"
              style={{ color: '#6A7282' }}
            >
              {body}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- الصفحة ---------- */
export default function Notifications() {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const canSend = title.trim() !== '' && body.trim() !== ''
  const showPreview = title.trim() !== '' || body.trim() !== ''

  const send = async () => {
    setBusy(true)
    try {
      await sendBroadcast({ title: title.trim(), body: body.trim() })
      setTitle('')
      setBody('')
      setToast({ text: 'تم إرسال الإشعار بنجاح لجميع المستخدمين المختارين' })
    } catch (e) {
      setToast({ text: e.message, error: true })
    } finally {
      setBusy(false)
      setConfirmOpen(false)
    }
  }

  return (
    <Layout title="الإشعارات" query={query} onQuery={setQuery}>
      <style>{`
        .qt-field {
          display: block;
          width: 100%;
          padding: 0 16px;
          border: 1px solid #E5E7EB;
          border-radius: 12px;
          background: #FFFFFF;
          color: #101828;
          font-size: 14px;
          outline: none;
          transition: border-color .15s ease, box-shadow .15s ease;
        }
        .qt-field::placeholder { color: #99A1AF; }
        .qt-field:focus { border-color: ${RED}; box-shadow: 0 0 0 3px rgba(231, 0, 11, .08); }
        input.qt-field { height: 46px; }
        textarea.qt-field { min-height: 126px; padding: 12px 16px; line-height: 1.7; resize: none; }

        .qt-send {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          height: 48px;
          border: 0;
          border-radius: 12px;
          background: ${RED};
          color: #FFFFFF;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 14px -4px rgba(231, 0, 11, .35);
          transition: filter .15s ease, transform .1s ease, opacity .15s ease;
        }
        .qt-send:hover:not(:disabled) { filter: brightness(.93); }
        .qt-send:active:not(:disabled) { transform: scale(0.99); }
        .qt-send:disabled { opacity: .5; cursor: not-allowed; box-shadow: none; }
        .qt-send:focus-visible { outline: 2px solid #111827; outline-offset: 2px; }
      `}</style>

      {/* مثبت من فوق عشان الكارت ما يتحركش لما المعاينة تظهر */}
      <div className="flex justify-center" style={{ paddingTop: 72 }}>
        <section
          className="w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
          style={{ maxWidth: 678 }}
        >
          <div className="flex items-center gap-[14px] border-b border-gray-100 px-6 py-[18px]">
            <div
              className="flex shrink-0 items-center justify-center"
              style={{ width: 44, height: 44, borderRadius: 12, background: '#FEF2F2', color: RED }}
            >
              <Icon name="send" size={20} />
            </div>
            <div>
              <h2 className="m-0" style={{ color: '#101828', fontSize: 16, fontWeight: 700 }}>
                إرسال إشعار عام
              </h2>
              <p className="mb-0 mt-[2px]" style={{ color: '#99A1AF', fontSize: 12.5 }}>
                أرسل إشعاراً لجميع المستخدمين أو لفئة محددة
              </p>
            </div>
          </div>

          <form
            className="flex flex-col gap-[18px] p-6"
            onSubmit={(e) => {
              e.preventDefault()
              if (canSend) setConfirmOpen(true)
            }}
          >
            <div>
              <label htmlFor="n-title" className="mb-[8px] block text-sm font-bold" style={{ color: '#101828' }}>
                عنوان الإشعار
              </label>
              <input
                id="n-title"
                type="text"
                className="qt-field"
                placeholder="مثال: تنبيه مهم للمتبرعين"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="n-body" className="mb-[8px] block text-sm font-bold" style={{ color: '#101828' }}>
                محتوى الإشعار
              </label>
              <textarea
                id="n-body"
                className="qt-field"
                placeholder="اكتب نص الإشعار هنا..."
                maxLength={500}
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <div className="mt-[8px] text-xs" style={{ color: '#99A1AF' }}>
                {body.length} حرف
              </div>
            </div>

            {showPreview && <Preview title={title} body={body} />}

            <button type="submit" className="qt-send" disabled={!canSend}>
              <Icon name="send" size={18} />
              <span>إرسال الإشعار الآن</span>
            </button>
          </form>
        </section>
      </div>

      {confirmOpen && (
        <ConfirmDialog
          icon="send"
          color={RED}
          soft="#FFE2E2"
          title="تأكيد إرسال الإشعار"
          text="سيتم إرسال هذا الإشعار لجميع المستخدمين المحددين. هل تؤكد الإرسال الآن؟"
          confirmLabel="إرسال الآن"
          busy={busy}
          onConfirm={send}
          onClose={() => setConfirmOpen(false)}
        />
      )}

      <Toast toast={toast} />
    </Layout>
  )
}