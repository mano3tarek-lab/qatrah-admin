/* cspell:disable */
import { useEffect, useRef, useState } from 'react'
import Layout, { Icon, RED, DARK } from '../components/Layout'
import ConfirmDialog from '../components/Confirmdialog'
import Toast from '../components/Toast'

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://patchier-reece-ungnarled.ngrok-free.dev')
  .replace(/\/+$/, '')
const API_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL : `${API_BASE_URL}/api`

const MAX_SIZE = 2 * 1024 * 1024 // 2 MB
const ALLOWED = ['image/png', 'image/jpeg', 'image/svg+xml']

const FILE_ORIGIN = API_URL.replace(/\/api$/, '')

const authHeaders = () => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  return {
    Accept: 'application/json',
    'ngrok-skip-browser-warning': 'true',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function badgesRequest(path = '', method = 'GET', body) {
  const response = await fetch(`${API_URL}/admin/dashboard/badges${path}`, {
    method,
    // مع FormData مفيش Content-Type: المتصفح بيحدده لوحده مع boundary للملف
    headers: authHeaders(),
    ...(body ? { body } : {}),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const errors = result?.errors ? Object.values(result.errors).flat().join(' ') : ''
    throw new Error(errors || result?.message || 'تعذر تنفيذ طلب البادجات')
  }
  return result
}

// رابط الصورة: نسبي -> مطلق، و http -> https (ngrok بيحوّله وبيكسر الطلب)
function imageUrl(v) {
  if (!v || typeof v !== 'string') return null
  const full = /^(https?:|data:|blob:)/i.test(v) ? v : `${FILE_ORIGIN}/${v.replace(/^\/+/, '')}`
  return full.replace(/^http:\/\/(?!localhost|127\.0\.0\.1)/i, 'https://')
}

// GET /api/admin/dashboard/badges
async function getBadges() {
  const result = await badgesRequest()
  const data = result?.data ?? result
  const list = Array.isArray(data) ? data : data?.data ?? data?.badges ?? data?.items
  if (!Array.isArray(list)) {
    console.warn('[Qatrah] رد البادجات غير متوقع:', result)
    throw new Error('صيغة قائمة البادجات غير متوقعة من الخادم')
  }
  return list
    .map((badge, index) => ({
      id: badge.id ?? badge.badge_id ?? index,
      name: String(badge.name ?? badge.title ?? '—'),
      threshold: Number(badge.threshold ?? badge.points ?? badge.required_points ?? 0),
      icon: imageUrl(badge.icon ?? badge.icone ?? badge.icon_url ?? badge.image ?? badge.image_url),
    }))
    .sort((x, y) => x.threshold - y.threshold)
}

// POST /api/admin/dashboard/badges  (multipart/form-data: name, threshold, icon)
async function createBadge({ name, threshold, icon }) {
  const body = new FormData()
  body.append('name', name)
  body.append('threshold', String(threshold))
  body.append('icon', icon)
  return badgesRequest('', 'POST', body)
}

// DELETE /api/admin/dashboard/badges/{id}
const deleteBadge = (id) => badgesRequest(`/${encodeURIComponent(id)}`, 'DELETE')

// صورة البادج، ولو فشلت بنعرض أيقونة بديلة
function BadgeImage({ src, alt }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className="qt-bdg-img flex items-center justify-center" style={{ color: '#99A1AF' }}>
        <Icon name="award" size={30} />
      </div>
    )
  }
  return <img src={src} alt={alt} className="qt-bdg-img" onError={() => setFailed(true)} />
}

const formatSize = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

export default function ManageBadges() {
  const [query, setQuery] = useState('')
  const [name, setName] = useState('')
  const [threshold, setThreshold] = useState('')
  const [icon, setIcon] = useState(null)
  const [preview, setPreview] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef(null)
  const [badges, setBadges] = useState(null)
  const [listError, setListError] = useState('')
  const [toDelete, setToDelete] = useState(null) // البادج المطلوب حذفه
  const [deleting, setDeleting] = useState(false)

  const loadBadges = () => {
    setListError('')
    return getBadges()
      .then(setBadges)
      .catch((e) => setListError(e.message))
  }

  useEffect(() => {
    let alive = true
    getBadges()
      .then((d) => alive && setBadges(d))
      .catch((e) => alive && setListError(e.message))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  // معاينة الصورة المختارة
  useEffect(() => {
    if (!icon) {
      setPreview(null)
      return undefined
    }
    const url = URL.createObjectURL(icon)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [icon])

  const pickFile = (file) => {
    if (!file) return
    if (!ALLOWED.includes(file.type)) {
      setErrors((e) => ({ ...e, icon: 'الصورة لازم تكون PNG أو JPEG أو SVG' }))
      return
    }
    if (file.size > MAX_SIZE) {
      setErrors((e) => ({ ...e, icon: `حجم الصورة ${formatSize(file.size)} وأقصى حجم مسموح 2 MB` }))
      return
    }
    setErrors((e) => ({ ...e, icon: '' }))
    setIcon(file)
  }

  const validate = () => {
    const next = {}
    if (!name.trim()) next.name = 'اكتب اسم البادج'
    const points = Number(threshold)
    if (threshold === '' || !Number.isInteger(points) || points < 1) {
      next.threshold = 'اكتب عدد نقاط صحيح (1 أو أكتر)'
    }
    if (!icon) next.icon = 'اختار صورة للبادج'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const reset = () => {
    setName('')
    setThreshold('')
    setIcon(null)
    setErrors({})
    if (fileRef.current) fileRef.current.value = ''
  }

  const confirmDelete = async () => {
    if (!toDelete || deleting) return
    setDeleting(true)
    try {
      await deleteBadge(toDelete.id)
      setBadges((list) => (list ?? []).filter((b) => b.id !== toDelete.id))
      setToast({ text: `تم حذف البادج "${toDelete.name}"` })
      setToDelete(null)
    } catch (err) {
      setToast({ text: err.message, error: true })
    } finally {
      setDeleting(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy || !validate()) return
    setBusy(true)
    try {
      await createBadge({ name: name.trim(), threshold: Number(threshold), icon })
      setToast({ text: 'تمت إضافة البادج بنجاح' })
      reset()
      loadBadges()
    } catch (err) {
      setToast({ text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout title="إدارة البادجات" query={query} onQuery={setQuery}>
      <style>{`
        .qt-bdg-input {
          width: 100%;
          height: 46px;
          padding: 0 14px;
          border: 1px solid #E5E7EB;
          border-radius: 12px;
          background: #FFFFFF;
          color: #101828;
          font-size: 14px;
          outline: none;
          transition: border-color .15s ease, box-shadow .15s ease;
        }
        .qt-bdg-input::placeholder { color: #99A1AF; }
        .qt-bdg-input:focus { border-color: ${RED}; box-shadow: 0 0 0 3px #E7000B26; }
        .qt-bdg-input.is-bad { border-color: ${RED}; }

        .qt-bdg-drop {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 170px;
          padding: 20px;
          border: 1.5px dashed #D1D5DC;
          border-radius: 14px;
          background: #F9FAFB;
          color: #6A7282;
          font-size: 13px;
          text-align: center;
          cursor: pointer;
          transition: border-color .15s ease, background-color .15s ease;
        }
        .qt-bdg-drop:hover, .qt-bdg-drop.is-drag { border-color: ${RED}; background: #FFF5F5; }
        .qt-bdg-drop.is-bad { border-color: ${RED}; }
        .qt-bdg-drop:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }

        .qt-bdg-submit {
          height: 46px;
          padding: 0 28px;
          border: 0;
          border-radius: 12px;
          background: ${RED};
          color: #FFFFFF;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: filter .15s ease, transform .1s ease, opacity .15s ease;
        }
        .qt-bdg-submit:hover:not(:disabled) { filter: brightness(.93); }
        .qt-bdg-submit:active:not(:disabled) { transform: scale(0.97); }
        .qt-bdg-submit:disabled { opacity: .6; cursor: default; }
        .qt-bdg-submit:focus-visible { outline: 2px solid ${DARK}; outline-offset: 2px; }

        .qt-bdg-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 280px;
          gap: 28px;
          align-items: start;
        }
        @media (max-width: 767px) { .qt-bdg-grid { grid-template-columns: 1fr; } }

        .qt-bdg-list {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 16px;
        }
        .qt-bdg-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          padding: 18px 14px 14px;
          border: 1px solid #F3F4F6;
          border-radius: 16px;
          background: #FFFFFF;
          box-shadow: 0 1px 2px rgba(16, 24, 40, .05);
          transition: box-shadow .2s ease, border-color .2s ease;
        }
        .qt-bdg-item:hover { border-color: #FECACA; box-shadow: 0 8px 20px rgba(16, 24, 40, .08); }
        .qt-bdg-img {
          width: 72px;
          height: 72px;
          object-fit: contain;
          border-radius: 14px;
          background: #F9FAFB;
        }
        .qt-bdg-del {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 34px;
          padding: 0 14px;
          border: 1px solid #FFC9C9;
          border-radius: 10px;
          background: #FEF2F2;
          color: #C10007;
          font-size: 13px;
          cursor: pointer;
          transition: background-color .15s ease, color .15s ease, transform .1s ease;
        }
        .qt-bdg-del:hover:not(:disabled) { background: ${RED}; border-color: ${RED}; color: #FFFFFF; }
        .qt-bdg-del:active:not(:disabled) { transform: scale(0.96); }
        .qt-bdg-del:disabled { opacity: .6; cursor: default; }
        .qt-bdg-del:focus-visible { outline: 2px solid ${DARK}; outline-offset: 2px; }
      `}</style>

      <form
        onSubmit={submit}
        noValidate
        className="mx-auto w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
        style={{ maxWidth: 820 }}
      >
        <div className="px-6 pt-6 pb-2">
          <div className="text-lg font-bold" style={{ color: '#101828' }}>
            إضافة بادج جديد
          </div>
          <div className="mt-1 text-[13px]" style={{ color: '#99A1AF' }}>
            البادج بيتمنح للمستخدم أوتوماتيك لما يوصل لعدد النقاط المحدد.
          </div>
        </div>

        <div className="qt-bdg-grid p-6">
          <div className="flex flex-col gap-[18px]">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold" style={{ color: '#364153' }}>
                اسم البادج
              </span>
              <input
                type="text"
                value={name}
                maxLength={100}
                placeholder="مثال: متبرع ذهبي"
                disabled={busy}
                onChange={(e) => {
                  setName(e.target.value)
                  setErrors((x) => ({ ...x, name: '' }))
                }}
                className={`qt-bdg-input ${errors.name ? 'is-bad' : ''}`}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && (
                <span className="text-xs" style={{ color: RED }}>
                  {errors.name}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold" style={{ color: '#364153' }}>
                عدد النقاط المطلوبة
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={threshold}
                placeholder="مثال: 100"
                disabled={busy}
                onChange={(e) => {
                  setThreshold(e.target.value)
                  setErrors((x) => ({ ...x, threshold: '' }))
                }}
                className={`qt-bdg-input ${errors.threshold ? 'is-bad' : ''}`}
                aria-invalid={Boolean(errors.threshold)}
                dir="ltr"
                style={{ textAlign: 'right' }}
              />
              {errors.threshold && (
                <span className="text-xs" style={{ color: RED }}>
                  {errors.threshold}
                </span>
              )}
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold" style={{ color: '#364153' }}>
              صورة البادج
            </span>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/svg+xml"
              hidden
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            <div
              role="button"
              tabIndex={0}
              className={`qt-bdg-drop ${dragging ? 'is-drag' : ''} ${errors.icon ? 'is-bad' : ''}`}
              onClick={() => !busy && fileRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  if (!busy) fileRef.current?.click()
                }
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                if (!busy) pickFile(e.dataTransfer.files?.[0])
              }}
            >
              {icon && preview ? (
                <>
                  <img
                    src={preview}
                    alt="معاينة البادج"
                    style={{ width: 96, height: 96, objectFit: 'contain', borderRadius: 12 }}
                  />
                  <span dir="ltr" className="max-w-full truncate" style={{ color: '#364153' }}>
                    {icon.name} · {formatSize(icon.size)}
                  </span>
                  <span>اضغط لتغيير الصورة</span>
                </>
              ) : (
                <>
                  <Icon name="plus" size={28} />
                  <span>اضغط أو اسحب الصورة هنا</span>
                  <span style={{ fontSize: 12, color: '#99A1AF' }}>PNG أو JPEG أو SVG · حتى 2 MB</span>
                </>
              )}
            </div>
            {errors.icon && (
              <span className="text-xs" style={{ color: RED }}>
                {errors.icon}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-6 py-4">
          <button type="submit" disabled={busy} className="qt-bdg-submit">
            {busy ? 'جاري الإضافة...' : 'إضافة البادج'}
          </button>
        </div>
      </form>

      {/* قائمة البادجات الموجودة + الحذف */}
      <section
        className="mx-auto mt-6 w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
        style={{ maxWidth: 820 }}
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-2">
          <div>
            <div className="text-lg font-bold" style={{ color: '#101828' }}>
              البادجات الحالية
            </div>
            <div className="mt-1 text-[13px]" style={{ color: '#99A1AF' }}>
              اختار بادج واضغط حذف لو عايز تشيله.
            </div>
          </div>
          {badges && (
            <span
              className="whitespace-nowrap text-xs"
              style={{ padding: '4px 12px', borderRadius: 999, background: '#F3F4F6', color: '#4A5565' }}
            >
              {badges.length} بادج
            </span>
          )}
        </div>

        <div className="p-6">
          {listError ? (
            <div className="py-10 text-center">
              <div className="mb-3 text-sm" style={{ color: RED }}>
                {listError}
              </div>
              <button type="button" className="qt-bdg-del" onClick={loadBadges}>
                إعادة المحاولة
              </button>
            </div>
          ) : !badges ? (
            <div className="py-10 text-center text-sm text-slate-400">جاري التحميل...</div>
          ) : badges.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">لا توجد بادجات حتى الآن</div>
          ) : (
            <div className="qt-bdg-list">
              {badges.map((b) => (
                <div key={b.id} className="qt-bdg-item">
                  <BadgeImage src={b.icon} alt={b.name} />
                  <div className="w-full truncate text-center text-[15px] font-semibold" style={{ color: '#101828' }}>
                    {b.name}
                  </div>
                  <div className="text-xs" style={{ color: '#6A7282' }}>
                    <span dir="ltr">{b.threshold}</span> نقطة
                  </div>
                  <button
                    type="button"
                    className="qt-bdg-del"
                    disabled={deleting}
                    onClick={() => setToDelete(b)}
                  >
                    <Icon name="trash" size={15} />
                    <span>حذف</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {toDelete && (
        <ConfirmDialog
          icon="trash"
          color={RED}
          soft="#FFE2E2"
          title="حذف البادج"
          text={`هل أنت متأكد من حذف بادج "${toDelete.name}"؟ لا يمكن التراجع عن الحذف.`}
          confirmLabel="تأكيد الحذف"
          busy={deleting}
          onConfirm={confirmDelete}
          onClose={() => !deleting && setToDelete(null)}
        />
      )}

      <Toast toast={toast} />
    </Layout>
  )
}