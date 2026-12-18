import { CheckCircle2, Loader2, Shield, Star } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useToastStore } from '../../stores/useToastStore.ts'
import { useTrackingStore } from '../../stores/useTrackingStore.ts'
import { ShinyButton } from '../ui/ShinyButton.tsx'

interface PostStayReviewFormProps {
  bookingCode: string
  submittedMessage?: string | null
  onSubmitted?: (message: string) => void
}

export function PostStayReviewForm({
  bookingCode,
  submittedMessage = null,
  onSubmitted,
}: PostStayReviewFormProps) {
  const showToast = useToastStore((state) => state.showToast)
  const {
    submittedReviewMessages,
    isSubmittingReview: isSubmitting,
    reviewError,
    clearReviewError,
    submitPostStayReview,
  } = useTrackingStore()

  const [rating, setRating] = useState(5)
  const [hoveredRating, setHoveredRating] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    clearReviewError()
  }, [bookingCode, clearReviewError])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isSubmitting) return

    const trimmedComment = comment.trim()
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      setValidationError('Pilih penilaian antara 1 hingga 5 bintang.')
      return
    }
    if (!trimmedComment) {
      setValidationError(
        'Mohon tuliskan catatan atau masukan Anda sebelum mengirim.',
      )
      return
    }

    setValidationError(null)
    clearReviewError()

    try {
      const responseMsg = await submitPostStayReview({
        booking_code: bookingCode,
        rating,
        comment: trimmedComment,
      })
      showToast('Ulasan pasca-sewa berhasil dikirim!')
      onSubmitted?.(responseMsg)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal mengirim ulasan. Silakan coba lagi.'
      showToast(message, 'error')
    }
  }

  const errorMessage = validationError || reviewError
  const normalizedCode = bookingCode.trim().toUpperCase()
  const activeSuccessMessage =
    submittedMessage ?? submittedReviewMessages[normalizedCode] ?? null
  if (activeSuccessMessage) {
    return (
      <div className="bg-white rounded-3xl border border-rindang-700/20 shadow-card p-6 sm:p-7 text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-full bg-rindang-100 text-rindang-900 flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-display text-xl font-bold text-rindang-900">
          Ulasan Tersimpan
        </h3>
        <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
          {activeSuccessMessage}
        </p>
      </div>
    )
  }

  const displayedRating = hoveredRating ?? rating

  return (
    <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6 sm:p-7 space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
          ULASAN PASCA-SEWA PENGHUNI
        </p>
        <h3 className="font-display text-xl sm:text-2xl font-extrabold text-rindang-900 mt-1">
          Bagikan Pengalaman Anda Selama Menetap
        </h3>
        <p className="text-xs text-ink-muted mt-1.5 flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-rindang-700 shrink-0" />
          <span>
            Ulasan Anda bersifat tertutup dan digunakan khusus untuk evaluasi
            internal kualitas layanan pengelola Kos Rindang.
          </span>
        </p>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-2">
            Penilaian Keseluruhan
          </span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                onMouseEnter={() => setHoveredRating(value)}
                onMouseLeave={() => setHoveredRating(null)}
                aria-label={`Beri ${value} bintang`}
                className="p-1 rounded-lg focus:outline-none focus:ring-2 focus:ring-coklat-muda cursor-pointer"
              >
                <Star
                  className={`w-7 h-7 transition-colors ${
                    value <= displayedRating
                      ? 'text-coklat-emas fill-coklat-emas'
                      : 'text-gray-200'
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 text-xs font-bold text-rindang-900">
              {displayedRating} / 5
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="postStayComment"
            className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5"
          >
            Catatan &amp; Masukan Anda{' '}
            <span className="font-normal normal-case text-ink-muted">
              (Wajib diisi)
            </span>
          </label>
          <textarea
            id="postStayComment"
            rows={4}
            minLength={1}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Ceritakan kenyamanan kamar, kebersihan, kecepatan respon admin, atau saran perbaikan..."
            className="w-full rounded-xl bg-rindang-50 border border-rindang-900/15 focus:bg-white focus:border-coklat-muda outline-none p-3.5 text-sm text-rindang-900 leading-relaxed resize-none transition"
          />
        </div>

        <ShinyButton type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Mengirim Ulasan...</span>
            </>
          ) : (
            <span>Kirim Ulasan Evaluasi</span>
          )}
        </ShinyButton>
      </form>
    </div>
  )
}
