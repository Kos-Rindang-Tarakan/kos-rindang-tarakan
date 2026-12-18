import { Compass, Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  RECOMMENDATION_EXTRA_FACILITIES,
  RECOMMENDATION_GENDERS,
  RECOMMENDATION_MAIN_REASONS,
  RECOMMENDATION_OCCUPATION_CATEGORIES,
  type RecommendationExtraFacility,
  type RecommendationGender,
  type RecommendationMainReason,
  type RecommendationOccupationCategory,
  type RecommendationPayload,
} from '../../types/recommendation.ts'

interface RecommendationProfileFormProps {
  initialProfile: RecommendationPayload
  isLoading: boolean
  onSubmit: (payload: RecommendationPayload) => void
}

export function RecommendationProfileForm({
  initialProfile,
  isLoading,
  onSubmit,
}: RecommendationProfileFormProps) {
  const [occupationCategory, setOccupationCategory] =
    useState<RecommendationOccupationCategory>(
      initialProfile.occupation_category,
    )
  const [gender, setGender] = useState<RecommendationGender>(
    initialProfile.gender,
  )
  const [mainReason, setMainReason] = useState<RecommendationMainReason>(
    initialProfile.main_reason,
  )
  const [desiredExtraFacility, setDesiredExtraFacility] =
    useState<RecommendationExtraFacility>(initialProfile.desired_extra_facility)
  const [ageInput, setAgeInput] = useState(String(initialProfile.age))
  const [distanceInput, setDistanceInput] = useState(
    String(initialProfile.distance_to_work_km),
  )
  const [validationError, setValidationError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (isLoading) return

    const parsedAge = Number(ageInput.trim())
    if (!Number.isInteger(parsedAge) || parsedAge < 15 || parsedAge > 80) {
      setValidationError(
        'Usia harus berupa bilangan bulat antara 15 hingga 80 tahun.',
      )
      return
    }

    const parsedDistance = Number(distanceInput.trim().replace(',', '.'))
    if (
      !distanceInput.trim() ||
      !Number.isFinite(parsedDistance) ||
      parsedDistance < 0 ||
      parsedDistance > 100
    ) {
      setValidationError(
        'Jarak ke tempat kerja/kampus harus antara 0 hingga 100 km.',
      )
      return
    }

    setValidationError(null)
    onSubmit({
      occupation_category: occupationCategory,
      gender,
      main_reason: mainReason,
      desired_extra_facility: desiredExtraFacility,
      age: parsedAge,
      distance_to_work_km: parsedDistance,
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-rindang-900/10 rounded-3xl p-6 sm:p-7 space-y-5 shadow-card"
    >
      <div className="pb-3 border-b border-gray-100">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-coklat-tua">
          PROFIL CALON PENGHUNI · AI RECOMMENDER
        </p>
        <h2 className="font-display text-lg font-extrabold text-rindang-900 mt-0.5">
          Sesuaikan Profil untuk Rekomendasi Kamar
        </h2>
      </div>

      {validationError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {validationError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="recOccupationSelect"
            className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5"
          >
            Kategori Pekerjaan
          </label>
          <select
            id="recOccupationSelect"
            value={occupationCategory}
            onChange={(event) =>
              setOccupationCategory(
                event.target.value as RecommendationOccupationCategory,
              )
            }
            className="w-full px-4 py-3 rounded-xl bg-rindang-50 border border-rindang-900/15 text-sm font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
          >
            {RECOMMENDATION_OCCUPATION_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5">
            Jenis Kelamin
          </span>
          <div className="grid grid-cols-2 gap-2">
            {RECOMMENDATION_GENDERS.map((option) => {
              const active = gender === option
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setGender(option)}
                  className={`py-3 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-rindang-900 border-rindang-900 text-coklat-emas'
                      : 'bg-rindang-50 border-rindang-900/15 text-rindang-900 hover:border-coklat-muda/60'
                  }`}
                >
                  {option}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="recMainReasonSelect"
            className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5"
          >
            Alasan Utama Memilih Kos
          </label>
          <select
            id="recMainReasonSelect"
            value={mainReason}
            onChange={(event) =>
              setMainReason(event.target.value as RecommendationMainReason)
            }
            className="w-full px-4 py-3 rounded-xl bg-rindang-50 border border-rindang-900/15 text-sm font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
          >
            {RECOMMENDATION_MAIN_REASONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="recExtraFacilitySelect"
            className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5"
          >
            Fasilitas Tambahan Diinginkan
          </label>
          <select
            id="recExtraFacilitySelect"
            value={desiredExtraFacility}
            onChange={(event) =>
              setDesiredExtraFacility(
                event.target.value as RecommendationExtraFacility,
              )
            }
            className="w-full px-4 py-3 rounded-xl bg-rindang-50 border border-rindang-900/15 text-sm font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
          >
            {RECOMMENDATION_EXTRA_FACILITIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="recAgeInput"
            className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5"
          >
            Usia (Tahun)
          </label>
          <input
            id="recAgeInput"
            type="number"
            min={15}
            max={80}
            step={1}
            value={ageInput}
            onChange={(event) => setAgeInput(event.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-rindang-50 border border-rindang-900/15 text-sm font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
          />
          <p className="text-[11px] text-ink-muted mt-1">
            Rentang valid 15–80 tahun (data latih: 21–40).
          </p>
        </div>

        <div>
          <label
            htmlFor="recDistanceInput"
            className="block text-xs font-bold uppercase tracking-wider text-rindang-900/70 mb-1.5"
          >
            Jarak ke Tempat Kerja / Kampus (km)
          </label>
          <input
            id="recDistanceInput"
            type="number"
            min={0}
            max={100}
            step="0.1"
            value={distanceInput}
            onChange={(event) => setDistanceInput(event.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-rindang-50 border border-rindang-900/15 text-sm font-semibold text-rindang-900 focus:outline-none focus:border-coklat-muda"
          />
          <p className="text-[11px] text-ink-muted mt-1">
            Rentang valid 0–100 km (data latih: 0,9–9,0 km).
          </p>
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full btn-shiny-brown inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-xs sm:text-sm font-bold shadow cursor-pointer disabled:opacity-60"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Menganalisis Profil...</span>
          </>
        ) : (
          <>
            <Compass className="w-4 h-4" />
            <span>Dapatkan Rekomendasi Kamar</span>
          </>
        )}
      </button>
    </form>
  )
}
