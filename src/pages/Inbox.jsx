/* cspell:disable */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout, { Icon, RED, DARK } from '../components/Layout'
import { getInbox, markAllNotificationsRead, markNotificationRead } from '../services/api'

// لون وأيقونة كل نوع إشعار
const TYPES = {
  alert: { icon: 'alert', bg: '#FFF7ED', color: '#F54900' },
  report: { icon: 'flag', bg: '#FEF2F2', color: RED },
  ai: { icon: 'monitor', bg: '#EFF6FF', color: '#155DFC' },
  success: { icon: 'shield', bg: '#F0FDF4', color: '#00A63E' },
}

function Item({ item, onOpen, onRead, onDismiss }) {
  const t = TYPES[item.type] ?? TYPES.alert
  return (
    <div className={`qt-inbox-item ${item.unread ? 'is-unread' : ''}`}>
      <div
        className="flex shrink-0 items-center justify-center"
        style={{ width: 40, height: 40, borderRadius: 12, background: t.bg, color: t.color }}
      >
        <Icon name={t.icon} size={20} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-[8px]">
          <span className="qt-inbox-title">{item.title}</span>
          {item.unread && (
            <span
              aria-label="غير مقروء"
              style={{ width: 8, height: 8, borderRadius: 999, background: RED, flexShrink: 0 }}
            />
          )}
        </div>
        <div className="qt-inbox-body">{item.body}</div>
        <div className="qt-inbox-meta">
          <span style={{ color: '#99A1AF' }}>{item.time}</span>
          {item.link && (
            <button type="button" className="qt-inbox-link is-red" onClick={() => onOpen(item)}>
              فتح الصفحة
            </button>
          )}
          {item.unread && (
            <button type="button" className="qt-inbox-link" onClick={() => onRead(item.id)}>
              تحديد كمقروء
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        className="qt-inbox-x"
        aria-label="حذف الإشعار"
        onClick={() => onDismiss(item.id)}
      >
        <Icon name="x" size={14} />
      </button>
    </div>
  )
}

export default function Inbox() {
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('all') // all | unread
  const [query, setQuery] = useState('')

  useEffect(() => {
    let alive = true
    getInbox()
      .then((d) => alive && setItems(d))
      .catch((e) => alive && setError(e.message))
    return () => {
      alive = false
    }
  }, [])

  const unreadCount = items ? items.filter((i) => i.unread).length : 0

  const rows = useMemo(() => {
    if (!items) return []
    const q = query.trim()
    return items.filter((i) => {
      if (tab === 'unread' && !i.unread) return false
      return !q || i.title.includes(q) || i.body.includes(q)
    })
  }, [items, tab, query])

  // التحديث فوري في الشاشة، والطلب بيتبعت في الخلفية
  const markRead = (id) => {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, unread: false } : i)))
    markNotificationRead(id).catch(() => {})
  }
  const markAll = () => {
    setItems((list) => list.map((i) => ({ ...i, unread: false })))
    markAllNotificationsRead().catch(() => {})
  }
  const dismiss = (id) => setItems((list) => list.filter((i) => i.id !== id))
  const open = (item) => {
    if (item.unread) markRead(item.id)
    navigate(item.link)
  }

  return (
    <Layout title="الإشعارات العامة" query={query} onQuery={setQuery}>
      <style>{`
        .qt-seg {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px;
          border: 1px solid #F3F4F6;
          border-radius: 12px;
          background: #FFFFFF;
          box-shadow: 0 1px 2px rgba(16, 24, 40, .05);
        }
        .qt-seg button {
          height: 34px;
          padding: 0 18px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #6A7282;
          font-size: 13px;
          white-space: nowrap;
          cursor: pointer;
          transition: background-color .15s ease, color .15s ease;
        }
        .qt-seg button:hover { color: #101828; }
        .qt-seg button.is-active,
        .qt-seg button.is-active:hover { background: ${DARK}; color: #FFFFFF; }
        .qt-seg button:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }

        .qt-markall {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 34px;
          padding: 0 14px;
          border: 1px solid #FFE2E2;
          border-radius: 10px;
          background: #FEF2F2;
          color: ${RED};
          font-size: 12.5px;
          cursor: pointer;
          transition: background-color .15s ease, transform .1s ease;
        }
        .qt-markall:hover { background: #FFE2E2; }
        .qt-markall:active { transform: scale(0.97); }
        .qt-markall:focus-visible { outline: 2px solid ${RED}; outline-offset: 2px; }

        .qt-inbox-item {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 20px 24px;
          background: #FFFFFF;
          transition: background-color .2s ease;
        }
        .qt-inbox-item + .qt-inbox-item { border-top: 1px solid #F3F4F6; }
        .qt-inbox-item.is-unread { background: #FFFCF8; }
        .qt-inbox-item:hover { background: #FAFAFB; }
        .qt-inbox-item.is-unread:hover { background: #FFF9F1; }

        .qt-inbox-title { font-size: 15px; font-weight: 500; color: #101828; }
        .is-unread .qt-inbox-title { font-weight: 700; }
        .qt-inbox-body { margin-top: 4px; font-size: 13px; line-height: 1.6; color: #6A7282; }
        .qt-inbox-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px 16px;
          margin-top: 10px;
          font-size: 11.5px;
        }
        .qt-inbox-link {
          padding: 0;
          border: 0;
          background: none;
          color: #99A1AF;
          font-size: 11.5px;
          cursor: pointer;
        }
        .qt-inbox-link:hover { color: #101828; text-decoration: underline; }
        .qt-inbox-link.is-red { color: ${RED}; }
        .qt-inbox-link.is-red:hover { color: #B80009; }

        .qt-inbox-x {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          padding: 0;
          border: 0;
          border-radius: 6px;
          background: none;
          color: #99A1AF;
          cursor: pointer;
          transition: background-color .15s ease, color .15s ease;
        }
        .qt-inbox-x:hover { background: #F3F4F6; color: #364153; }
        .qt-inbox-x:focus-visible { outline: 2px solid ${RED}; outline-offset: 1px; }
      `}</style>

      <div className="mx-auto w-full" style={{ maxWidth: 773 }}>
        <div className="mb-[20px] flex flex-wrap items-center justify-between gap-[12px]">
          <div className="qt-seg" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'all'}
              className={tab === 'all' ? 'is-active' : ''}
              onClick={() => setTab('all')}
            >
              الكل
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'unread'}
              className={tab === 'unread' ? 'is-active' : ''}
              onClick={() => setTab('unread')}
            >
              غير المقروءة <span dir="ltr">({unreadCount})</span>
            </button>
          </div>

          {unreadCount > 0 && (
            <button type="button" className="qt-markall" onClick={markAll}>
              <Icon name="check" size={14} strokeWidth={2.2} />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}
        </div>

        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          {error ? (
            <div className="py-16 text-center text-sm" style={{ color: RED }}>
              {error}
            </div>
          ) : !items ? (
            <div className="py-16 text-center text-sm text-slate-400">جاري التحميل...</div>
          ) : rows.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              {tab === 'unread' ? 'لا توجد إشعارات غير مقروءة' : 'لا توجد إشعارات'}
            </div>
          ) : (
            rows.map((i) => (
              <Item key={i.id} item={i} onOpen={open} onRead={markRead} onDismiss={dismiss} />
            ))
          )}
        </section>
      </div>
    </Layout>
  )
}