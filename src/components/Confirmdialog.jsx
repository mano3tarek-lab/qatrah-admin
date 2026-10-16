/* cspell:disable */
import { useEffect } from 'react'
import { Icon } from './Layout'

/* نافذة تأكيد مشتركة (التبرئة / الحظر / قبول ورفض البلاغ ...)
   الستايل بتاعها (.qt-overlay / .qt-dialog) موجود في Layout.jsx
   props: icon (اسم أيقونة من Layout), color (لون زر التأكيد واللون الافتراضي للأيقونة),
          soft (خلفية الدايرة), iconColor (اختياري), title, text,
          confirmLabel, busy, onConfirm, onClose */
export default function ConfirmDialog({
  icon,
  color,
  soft,
  iconColor,
  title,
  text,
  confirmLabel,
  busy = false,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  return (
    <div
      className="qt-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="qt-dlg-title" className="qt-dialog">
        <div className="qt-dialog-icon" style={{ background: soft, color: iconColor ?? color }}>
          <Icon name={icon} size={26} />
        </div>
        <div id="qt-dlg-title" className="qt-dialog-title">
          {title}
        </div>
        <p className="qt-dialog-text">{text}</p>
        <div className="qt-dialog-actions">
          <button
            type="button"
            autoFocus
            disabled={busy}
            onClick={onConfirm}
            className="qt-dlg-btn is-confirm"
            style={{ background: color }}
          >
            {confirmLabel}
          </button>
          <button type="button" disabled={busy} onClick={onClose} className="qt-dlg-btn is-cancel">
            إلغاء
          </button>
        </div>
      </div>
    </div>
  )
}