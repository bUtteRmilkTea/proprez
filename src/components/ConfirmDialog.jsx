import { useEffect } from 'react'

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="ctl-dialog-backdrop" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ctl-dialog-title"
        className="ctl-dialog"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="ctl-dialog-title" className="ctl-dialog__title">
          {title}
        </h2>
        <p className="ctl-dialog__message">{message}</p>
        <div className="ctl-dialog__actions">
          <button type="button" className="ctl-button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="ctl-button ctl-button--danger" onClick={onConfirm} autoFocus>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
