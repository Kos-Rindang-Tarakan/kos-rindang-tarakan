import { useEffect } from 'react'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx'
import { ForecastChartCard } from '../../components/admin/ForecastChartCard.tsx'
import { KpiCardGrid } from '../../components/admin/KpiCardGrid.tsx'
import { useAdminOperationsStore } from '../../stores/admin/useAdminOperationsStore.ts'

export function AdminAnalyticsPage() {
  const {
    kpi,
    forecast,
    forecastMonthsAhead,
    isLoadingKpi,
    isLoadingForecast,
    kpiError,
    forecastError,
    fetchKpi,
    fetchForecast,
  } = useAdminOperationsStore()

  useEffect(() => {
    void fetchKpi()
    void fetchForecast(useAdminOperationsStore.getState().forecastMonthsAhead)
  }, [fetchKpi, fetchForecast])

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="PERFORMA & PERKIRAAN HUNIAN"
        title="Analitik & Prediksi Okupansi"
        description="Pantau ringkasan kondisi kos serta perkiraan tingkat keterisian kamar untuk beberapa bulan ke depan."
      />

      <KpiCardGrid
        kpi={kpi}
        isLoading={isLoadingKpi}
        errorMessage={kpiError}
        onRetry={() => void fetchKpi({ force: true })}
      />

      <ForecastChartCard
        data={forecast}
        monthsAhead={forecastMonthsAhead}
        isLoading={isLoadingForecast}
        errorMessage={forecastError}
        onMonthsChange={(months) => void fetchForecast(months)}
        onRetry={() =>
          void fetchForecast(forecastMonthsAhead, { force: true })
        }
      />
    </div>
  )
}
