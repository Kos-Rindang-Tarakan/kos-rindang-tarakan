import { AlertTriangle, Loader2, X } from 'lucide-react'
import { Modal } from '../ui/Modal.tsx'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface ConfirmDialogModalProps {
  isOpen: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
  isSubmitting?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialogModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  tone = 'primary',
  isSubmitting = false,
  onConfirm,
  onClose,
}: ConfirmDialogModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      labelledBy="confirm-dialog-title"
      maxWidthClass="max-w-md"
    >
      <div className="p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                tone === 'danger'
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-coklat-soft text-coklat-tua'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h3
                id="confirm-dialog-title"
                className="font-display text-lg font-extrabold text-rindang-900"
              >
                {title}
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-rindang-900 hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-gray-100">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>

          {tone === 'danger' ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onConfirm}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{confirmLabel}</span>
            </button>
          ) : (
            <ShinyButton size="sm" disabled={isSubmitting} onClick={onConfirm}>
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{confirmLabel}</span>
            </ShinyButton>
          )}
        </div>
      </div>
    </Modal>
  )
}
