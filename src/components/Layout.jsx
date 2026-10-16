/* cspell:disable */
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import logo from '../assets/logo-light.png'
import wordmark from '../assets/wordmark.png'
import qatrahText from '../assets/qatrah-text.png'
import ConfirmDialog from './ConfirmDialog'
import { getShell, logout } from '../services/api'

/* ---------- ألوان مشتركة ---------- */
export const RED = '#E7000B' // الأحمر الأساسي (أزرار، فورم)
export const NAV_RED = '#E31E2F' // أحمر القائمة الجانبية
export const DARK = '#111827' // خلفية القائمة الجانبية
export const PAGE_BG = '#F7F8FA'

// أول حرف من الاسم (للأفاتار) — بيشتغل مع الحروف العربية والإيموجي صح
export const initialOf = (name) => [...String(name ?? '').trim()][0] ?? ''

/* ---------- الأيقونات ---------- */
const ICONS = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17 14c3 0 5 2 5 5" />
    </>
  ),
  alert: (
    <>
      <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </>
  ),
  ban: (
    <>
      <circle cx="12" cy="12" r="9" />
      <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
    </>
  ),
  bell: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
      <path d="M10.3 21a2 2 0 0 0 3.4 0" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.5" y2="16.5" />
    </>
  ),
  drop: <path d="M12 2.5S5 10 5 15a7 7 0 0 0 14 0c0-5-7-12.5-7-12.5z" />,
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  check: <path d="M4 12.5l5 5L20 6.5" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  // سهم مثلث بحز من تحت وخط في النص (أيقونة الإرسال زي التصميم)
  send: (
    <>
      <path d="M12 3l7.5 17.5L12 16.5 4.5 20.5z" />
      <path d="M12 9v7.5" />
    </>
  ),
  flag: <path d="M5 21V4M5 4h13l-2.5 4.5L18 13H5" />,
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M12 16v4M8 20h8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  lock: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </>
  ),
}

export function Icon({ name, size = 20, ...rest }) {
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
      {...rest}
    >
      {ICONS[name]}
    </svg>
  )
}

/* ---------- القائمة الجانبية ---------- */
function Sidebar({ admin, menu }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <aside
      className="sticky top-0 hidden h-screen shrink-0 flex-col text-white lg:flex"
      style={{ background: DARK, width: 'clamp(232px, 17.3vw, 272px)' }}
    >
      <div className="px-5 pt-7 pb-5 text-center">
        <div className="flex items-center justify-center gap-3">
          <img src={logo} alt="" style={{ height: 66 }} />
          {/* dir=ltr عشان الكلمتين يتحاذوا على اليمين زي التصميم */}
          <div dir="ltr" className="flex flex-col items-end">
            <img src={wordmark} alt="قطرة" style={{ height: 65 }} />
            <img src={qatrahText} alt="QATRAH" style={{ width: 88, marginTop: -6 }} />
          </div>
        </div>
        <div className="mt-4 text-[11px] text-slate-400">لوحة التحكم و الإدارة</div>
      </div>

      <div className="mx-5 border-t border-white/10" />

      <nav className="flex-1 px-3 pt-5">
        <div className="px-3 pb-3 text-[11px] text-slate-400">القائمة الرئيسية</div>
        <div className="flex flex-col gap-1">
          {menu.map((item) => {
            const isActive = Boolean(item.path) && pathname.startsWith(item.path)
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => item.path && navigate(item.path)}
                className={`qt-nav flex w-full items-center gap-3 px-3.5 text-start ${
                  isActive ? 'is-active' : ''
                }`}
                style={{ height: 44, border: 0, borderRadius: 12, fontSize: 14 }}
              >
                <Icon name={item.icon} size={18} />
                <span className="whitespace-nowrap">{item.label}</span>
                {item.badge ? (
                  <span
                    className="ms-auto flex items-center justify-center text-white"
                    style={{
                      minWidth: 20,
                      height: 20,
                      padding: '0 6px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      background: isActive ? DARK : NAV_RED,
                    }}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </nav>

      <div className="border-t border-white/10" style={{ padding: 12 }}>
        <button
          type="button"
          aria-label="الملف الشخصي"
          onClick={() => navigate('/profile')}
          className={`qt-userbox flex w-full items-center gap-3 text-start ${
            pathname === '/profile' ? 'is-active' : ''
          }`}
          style={{ padding: 8, border: 0, borderRadius: 12, color: '#fff' }}
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold"
            style={{ background: RED }}
          >
            {initialOf(admin?.name) || admin?.initial}
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-sm font-semibold">{admin?.name}</div>
            <div dir="ltr" className="truncate text-right text-[11px] text-slate-400">
              {admin?.email}
            </div>
          </div>
        </button>
      </div>
    </aside>
  )
}

/* ---------- قائمة المشرف (الأفاتار فوق) ---------- */
function UserMenu({ admin }) {
  const navigate = useNavigate()
  const wrapRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  // قفل القائمة لما أضغط برا أو Escape (ومتتقفلش وأنا في نافذة التأكيد)
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (!confirmOpen && wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape' && !confirmOpen) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, confirmOpen])

  const goProfile = () => {
    setOpen(false)
    navigate('/profile')
  }

  const doLogout = async () => {
    setBusy(true)
    await logout()
    navigate('/', { replace: true, state: { loggedOut: true } })
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label="قائمة المشرف"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="qt-avatar flex h-10 w-10 items-center justify-center rounded-full font-bold text-white"
        style={{ background: RED, border: 0, padding: 0, borderRadius: 999, cursor: 'pointer' }}
      >
        {initialOf(admin?.name) || admin?.initial}
      </button>

      {open && (
        <div role="menu" className="qt-menu">
          <div className="qt-menu-head">
            <div style={{ fontSize: 14, fontWeight: 700, color: '#101828' }}>{admin?.name}</div>
            <div
              dir="ltr"
              style={{ marginTop: 2, fontSize: 11, color: '#99A1AF', textAlign: 'right' }}
            >
              {admin?.email}
            </div>
          </div>
          <button type="button" role="menuitem" className="qt-menu-item" onClick={goProfile}>
            <Icon name="user" size={16} />
            <span>ملفي الشخصي</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="qt-menu-item is-danger"
            onClick={() => setConfirmOpen(true)}
          >
            <Icon name="logout" size={16} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      )}

      {confirmOpen && (
        <ConfirmDialog
          icon="logout"
          color={RED}
          soft="#FFE2E2"
          title="تأكيد تسجيل الخروج"
          text="هل تريد إنهاء الجلسة الحالية والعودة إلى شاشة تسجيل الدخول؟"
          confirmLabel="تسجيل الخروج"
          busy={busy}
          onConfirm={doLogout}
          onClose={() => setConfirmOpen(false)}
        />
      )}
    </div>
  )
}

/* ---------- الشريط العلوي ---------- */
function Topbar({ admin, title, query, onQuery }) {
  const navigate = useNavigate()
  return (
    <header
      className="grid grid-cols-3 items-center border-b border-gray-100 bg-white px-6"
      style={{ height: 72 }}
    >
      <div className="relative w-full justify-self-start" style={{ maxWidth: 360 }}>
        <input
          type="text"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="ابحث عن مستخدم، رقم قومي، فصيلة دم..."
          className="qt-search w-full bg-gray-50 outline-none"
          style={{
            height: 40,
            borderRadius: 12,
            border: '1px solid #E5E7EB',
            paddingRight: 16,
            paddingLeft: 40,
            fontSize: 13,
          }}
        />
        <Icon
          name="search"
          size={18}
          className="absolute top-1/2 -translate-y-1/2 text-slate-400"
          style={{ left: 12 }}
        />
      </div>

      <div className="text-center text-base font-bold text-slate-900">{title}</div>

      <div className="flex items-center gap-4 justify-self-end">
        <button
          type="button"
          aria-label="الإشعارات"
          onClick={() => navigate('/inbox')}
          className="relative text-slate-700"
          style={{ background: 'transparent', border: 0, padding: 4, cursor: 'pointer' }}
        >
          <Icon name="bell" size={22} />
          <span
            className="absolute rounded-full"
            style={{ top: 2, right: 4, width: 8, height: 8, background: RED }}
          />
        </button>
        <UserMenu admin={admin} />
      </div>
    </header>
  )
}

/* ---------- الإطار المشترك لكل الصفحات ---------- */
export default function Layout({
  title = 'إدارة المستخدمين',
  query = '',
  onQuery = () => {},
  children,
}) {
  const [shell, setShell] = useState(null)

  useEffect(() => {
    let alive = true
    getShell()
      .then((d) => alive && setShell(d))
      .catch(() => {})
    // لما الملف الشخصي يتحفظ، الاسم والأفاتار في السايد بار والشريط العلوي بيتحدثوا
    const onProfile = (e) =>
      setShell((cur) => (cur ? { ...cur, admin: { ...cur.admin, ...e.detail } } : cur))
    window.addEventListener('qt-profile-saved', onProfile)
    return () => {
      alive = false
      window.removeEventListener('qt-profile-saved', onProfile)
    }
  }, [])

  return (
    <div className="flex min-h-screen" style={{ background: PAGE_BG }}>
      <style>{`
        .qt-search:focus { border-color: ${RED} !important; }

        .qt-nav {
          background: transparent;
          color: #D1D5DC;
          cursor: pointer;
          transition: background-color .15s ease, color .15s ease;
        }
        .qt-nav:hover { background: rgba(255, 255, 255, .06); color: #fff; }
        .qt-nav.is-active,
        .qt-nav.is-active:hover { background: ${NAV_RED}; color: #fff; }

        .qt-userbox { background: transparent; cursor: pointer; transition: background-color .15s ease; }
        .qt-userbox:hover, .qt-userbox.is-active { background: rgba(255, 255, 255, .06); }
        .qt-userbox:focus-visible { outline: 2px solid ${RED}; outline-offset: 1px; }

        /* ---- قائمة المشرف ---- */
        .qt-avatar { transition: box-shadow .15s ease; }
        .qt-avatar:hover { box-shadow: 0 0 0 4px #E7000B1F; }
        .qt-avatar:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }
        .qt-menu {
          position: absolute;
          top: calc(100% + 10px);
          left: 0;
          z-index: 50;
          width: 240px;
          overflow: hidden;
          border-radius: 14px;
          border: 1px solid #F3F4F6;
          background: #FFFFFF;
          box-shadow: 0 10px 30px -6px rgba(16, 24, 40, .18);
          animation: qt-pop .12s ease;
        }
        @keyframes qt-pop { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
        .qt-menu-head { padding: 14px 16px; border-bottom: 1px solid #F3F4F6; }
        .qt-menu-item {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          height: 42px;
          padding: 0 16px;
          border: 0;
          background: transparent;
          color: #4A5565;
          font-size: 13px;
          text-align: start;
          cursor: pointer;
          transition: background-color .15s ease;
        }
        .qt-menu-item:hover, .qt-menu-item:focus-visible { background: #F9FAFB; outline: 0; }
        .qt-menu-item.is-danger { color: ${RED}; }
        .qt-menu-item.is-danger:hover, .qt-menu-item.is-danger:focus-visible { background: #FEF2F2; }

        /* ---- نافذة منبثقة مشتركة (تأكيد + عرض صورة) ---- */
        .qt-overlay {
          position: fixed;
          inset: 0;
          z-index: 60;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          background: rgba(0, 0, 0, .5);
          animation: qt-fade .15s ease;
        }
        .qt-overlay.is-blur {
          background: rgba(0, 0, 0, .55);
          -webkit-backdrop-filter: blur(6px);
          backdrop-filter: blur(6px);
        }
        @keyframes qt-fade { from { opacity: 0; } to { opacity: 1; } }
        .qt-dialog {
          width: min(453px, 100%);
          padding: 32px;
          border-radius: 16px;
          background: #FFFFFF;
          text-align: center;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, .25);
        }
        .qt-dialog-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 56px;
          height: 56px;
          margin: 0 auto 16px;
          border-radius: 999px;
        }
        .qt-dialog-title { font-size: 18px; font-weight: 700; color: #101828; }
        .qt-dialog-text {
          margin: 8px 0 24px;
          font-size: 14px;
          line-height: 1.7;
          color: #6A7282;
        }
        .qt-dialog-actions { display: flex; gap: 12px; }
        .qt-dlg-btn {
          flex: 1;
          height: 46px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: filter .15s ease, transform .1s ease, opacity .15s ease, background-color .15s ease;
        }
        .qt-dlg-btn:disabled { opacity: .6; cursor: default; }
        .qt-dlg-btn:active:not(:disabled) { transform: scale(0.97); }
        .qt-dlg-btn.is-confirm { border: 0; color: #FFFFFF; }
        .qt-dlg-btn.is-confirm:hover:not(:disabled) { filter: brightness(.93); }
        .qt-dlg-btn.is-cancel { border: 1px solid #E5E7EB; background: #FFFFFF; color: #364153; }
        .qt-dlg-btn.is-cancel:hover:not(:disabled) { background: #F9FAFB; }
        .qt-dlg-btn:focus-visible { outline: 2px solid ${DARK}; outline-offset: 2px; }
      `}</style>

      <Sidebar admin={shell?.admin} menu={shell?.menu ?? []} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar admin={shell?.admin} title={title} query={query} onQuery={onQuery} />
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}