import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { OccupancyForecastData } from '../../types/admin.ts'

interface ForecastChartCardProps {
  data: OccupancyForecastData | null
  monthsAhead: number
  isLoading: boolean
  errorMessage: string | null
  onMonthsChange: (months: number) => void
  onRetry: () => void
}

interface ChartPoint {
  month: string
  value: number
  isForecast: boolean
  lower?: number
  upper?: number
}

const MONTH_OPTIONS = [1, 2, 3, 4, 5, 6] as const

function formatMonthLabel(monthCode: string): string {
  const [year, month] = monthCode.split('-')
  if (!year || !month) return monthCode
  const date = new Date(Number(year), Number(month) - 1, 1)
  return date.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
}

export function ForecastChartCard({
  data,
  monthsAhead,
  isLoading,
  errorMessage,
  onMonthsChange,
  onRetry,
}: ForecastChartCardProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  const points: ChartPoint[] = data
    ? [
        ...data.historical.map((item) => ({
          month: item.month,
          value: item.occupancy_rate,
          isForecast: false,
        })),
        ...data.forecast.map((item) => ({
          month: item.month,
          value: item.predicted_occupancy_rate,
          isForecast: true,
          lower: item.lower_bound,
          upper: item.upper_bound,
        })),
      ]
    : []

  const chartWidth = 820
  const chartHeight = 280
  const padLeft = 48
  const padRight = 28
  const padTop = 24
  const padBottom = 42
  const innerWidth = chartWidth - padLeft - padRight
  const innerHeight = chartHeight - padTop - padBottom

  const allValues = points.flatMap((pt) =>
    pt.isForecast
      ? [pt.value, pt.lower ?? pt.value, pt.upper ?? pt.value]
      : [pt.value],
  )
  const minVal = allValues.length
    ? Math.max(0, Math.floor((Math.min(...allValues) - 6) / 5) * 5)
    : 50
  const maxVal = allValues.length
    ? Math.min(100, Math.ceil((Math.max(...allValues) + 4) / 5) * 5)
    : 100
  const valueRange = Math.max(10, maxVal - minVal)

  const getX = (index: number): number => {
    if (points.length <= 1) return padLeft + innerWidth / 2
    return padLeft + (index / (points.length - 1)) * innerWidth
  }

  const getY = (val: number): number => {
    const ratio = (val - minVal) / valueRange
    return padTop + innerHeight - ratio * innerHeight
  }

  const historicalCount = data?.historical.length ?? 0

  const historicalPath = points
    .slice(0, historicalCount)
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(pt.value)}`)
    .join(' ')

  const forecastStartIdx = Math.max(0, historicalCount - 1)
  const forecastPath = points
    .slice(forecastStartIdx)
    .map(
      (pt, offset) =>
        `${offset === 0 ? 'M' : 'L'} ${getX(forecastStartIdx + offset)} ${getY(pt.value)}`,
    )
    .join(' ')

  const confidenceBandPoints = (() => {
    if (!data || data.forecast.length < 2) return ''
    const upperCoords = data.forecast.map(
      (item, idx) => `${getX(historicalCount + idx)},${getY(item.upper_bound)}`,
    )
    const lowerCoords = [...data.forecast]
      .reverse()
      .map(
        (item, revIdx) =>
          `${getX(historicalCount + data.forecast.length - 1 - revIdx)},${getY(item.lower_bound)}`,
      )
    return [...upperCoords, ...lowerCoords].join(' ')
  })()

  const singleForecastBand =
    data && data.forecast.length === 1
      ? {
          x: getX(historicalCount),
          yUpper: getY(data.forecast[0].upper_bound),
          yLower: getY(data.forecast[0].lower_bound),
        }
      : null

  const yTicks = Array.from({ length: 5 }, (_, idx) => {
    return Number((minVal + (valueRange / 4) * idx).toFixed(0))
  })

  const hoveredPoint = hoveredIndex !== null ? points[hoveredIndex] : null

  return (
    <div className="bg-white rounded-3xl border border-rindang-900/10 shadow-card p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-coklat-tua">
            PREDIKSI OKUPANSI BULANAN
          </p>
          <h2 className="font-display text-xl font-extrabold text-rindang-900 mt-0.5">
            Prediksi Okupansi Bulanan
          </h2>
          {data && (
            <p className="text-xs text-ink-muted mt-0.5">
              Total kapasitas:{' '}
              <strong className="text-rindang-900">{data.total_rooms}</strong>{' '}
              unit kamar
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-rindang-50 border border-rindang-900/15 text-xs">
            <span className="font-semibold text-ink-muted">Rentang Waktu:</span>
            <select
              value={monthsAhead}
              onChange={(event) => onMonthsChange(Number(event.target.value))}
              className="bg-transparent font-bold text-rindang-900 focus:outline-none cursor-pointer"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} Bulan ke Depan
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={isLoading}
            onClick={onRetry}
            className="p-2.5 rounded-xl border border-rindang-900/15 text-rindang-900 hover:bg-rindang-50 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Muat Ulang Prediksi"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-2xl bg-coklat-soft border border-coklat-muda/40 p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-coklat-tua mx-auto" />
          <h3 className="font-display text-lg font-bold text-rindang-900">
            Layanan Prediksi Belum Tersedia
          </h3>
          <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="btn-shiny-brown inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Coba Muat Ulang</span>
          </button>
        </div>
      ) : isLoading && !data ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted">
          <Loader2 className="w-5 h-5 animate-spin text-coklat-tua" />
          <span>Memuat hasil prediksi okupansi...</span>
        </div>
      ) : data && points.length === 0 ? (
        <div className="py-14 px-6 text-center text-xs text-ink-muted">
          Belum ada data historis yang cukup untuk membuat prediksi okupansi.
        </div>
      ) : data ? (
        <>
          {data.warnings.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <ul className="space-y-1 leading-relaxed list-disc pl-4">
                {data.warnings.map((warning, index) => (
                  <li key={`${index}-${warning}`}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-2 font-semibold text-rindang-900">
                <span className="w-4 h-0.5 bg-rindang-900 inline-block" />
                Historis Aktual
              </span>
              <span className="inline-flex items-center gap-2 font-semibold text-coklat-tua">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-coklat-muda inline-block" />
                Prediksi Okupansi
              </span>
              <span className="inline-flex items-center gap-2 text-ink-muted">
                <span className="w-3.5 h-3 rounded-xs bg-coklat-emas/35 border border-coklat-muda/40 inline-block" />
                Rentang Perkiraan
              </span>
            </div>

            <div className="h-7 flex items-center md:justify-end shrink-0">
              {hoveredPoint && (
                <div className="px-3 py-1 rounded-full bg-rindang-900 text-white text-[11px] font-semibold whitespace-nowrap leading-none inline-flex items-center gap-1">
                  <span>{formatMonthLabel(hoveredPoint.month)}:</span>
                  <span className="text-coklat-emas font-bold">
                    {hoveredPoint.value}%
                  </span>
                  {hoveredPoint.isForecast &&
                    hoveredPoint.lower !== undefined &&
                    hoveredPoint.upper !== undefined && (
                      <span className="text-gray-300">
                        ({hoveredPoint.lower}%–{hoveredPoint.upper}%)
                      </span>
                    )}
                </div>
              )}
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full min-w-[660px] h-auto"
              role="img"
              aria-label="Grafik historis dan prediksi tingkat okupansi bulanan"
            >
              {yTicks.map((tick) => {
                const y = getY(tick)
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      stroke="#E2EAE6"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="#50635B"
                    >
                      {tick}%
                    </text>
                  </g>
                )
              })}

              {confidenceBandPoints && (
                <polygon
                  points={confidenceBandPoints}
                  fill="#DFBB82"
                  fillOpacity="0.28"
                />
              )}

              {singleForecastBand && (
                <g stroke="#C49A6C" strokeWidth="2.5" strokeOpacity="0.65">
                  <line
                    x1={singleForecastBand.x}
                    y1={singleForecastBand.yUpper}
                    x2={singleForecastBand.x}
                    y2={singleForecastBand.yLower}
                  />
                  <line
                    x1={singleForecastBand.x - 6}
                    y1={singleForecastBand.yUpper}
                    x2={singleForecastBand.x + 6}
                    y2={singleForecastBand.yUpper}
                  />
                  <line
                    x1={singleForecastBand.x - 6}
                    y1={singleForecastBand.yLower}
                    x2={singleForecastBand.x + 6}
                    y2={singleForecastBand.yLower}
                  />
                </g>
              )}

              {historicalPath && (
                <path
                  d={historicalPath}
                  fill="none"
                  stroke="#093022"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {forecastPath && (
                <path
                  d={forecastPath}
                  fill="none"
                  stroke="#C49A6C"
                  strokeWidth="3"
                  strokeDasharray="6 5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {points.map((pt, idx) => {
                const cx = getX(idx)
                const cy = getY(pt.value)
                const isHovered = hoveredIndex === idx

                return (
                  <g
                    key={pt.month}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 6.5 : 4.5}
                      fill={pt.isForecast ? '#C49A6C' : '#093022'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={chartHeight - 14}
                      textAnchor="middle"
                      fontSize={points.length > 14 ? '9.5' : '10.5'}
                      fontWeight={pt.isForecast ? '700' : '500'}
                      fill={pt.isForecast ? '#8F6632' : '#50635B'}
                    >
                      {formatMonthLabel(pt.month)}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="overflow-x-auto border border-rindang-900/10 rounded-2xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-rindang-50 border-b border-rindang-900/10 text-ink-muted uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Bulan Prediksi</th>
                  <th className="py-3 px-4">Prediksi Okupansi</th>
                  <th className="py-3 px-4">Batas Bawah</th>
                  <th className="py-3 px-4">Batas Atas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.forecast.map((row) => (
                  <tr key={row.month} className="hover:bg-rindang-50/70">
                    <td className="py-3 px-4 font-bold text-rindang-900">
                      {formatMonthLabel(row.month)}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-coklat-tua">
                      {row.predicted_occupancy_rate}%
                    </td>
                    <td className="py-3 px-4 text-ink-muted">
                      {row.lower_bound}%
                    </td>
                    <td className="py-3 px-4 text-ink-muted">
                      {row.upper_bound}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  )
}
