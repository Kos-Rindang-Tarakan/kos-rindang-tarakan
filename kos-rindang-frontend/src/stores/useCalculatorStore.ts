import { create } from 'zustand'
import { calculateCost } from '../services/roomService.ts'
import type {
  CalculateCostPayload,
  CalculateCostResult,
  DailyAddonSelection,
} from '../types/room.ts'
import { formatUserFriendlyApiError } from '../utils/apiErrorMessages.ts'

interface CalculatorState {
  durationMonths: number
  selectedAddonIds: string[]
  selectedDailyAddons: DailyAddonSelection[]
  calcResult: CalculateCostResult | null
  calcError: string | null
  isCalculating: boolean
  setDurationMonths: (months: number) => void
  toggleAddon: (addonId: string) => void
  toggleDailyAddon: (addonId: string) => void
  updateDailyAddon: (
    addonId: string,
    field: 'estimated_days' | 'quantity',
    value: number,
  ) => void
  calculateEstimate: (payload: CalculateCostPayload) => Promise<void>
}

let activeCalcRequestId = 0

export const useCalculatorStore = create<CalculatorState>((set) => ({
  durationMonths: 3,
  selectedAddonIds: [],
  selectedDailyAddons: [],
  calcResult: null,
  calcError: null,
  isCalculating: false,

  setDurationMonths: (months) => set({ durationMonths: months }),

  toggleAddon: (addonId) =>
    set((state) => ({
      selectedAddonIds: state.selectedAddonIds.includes(addonId)
        ? state.selectedAddonIds.filter((id) => id !== addonId)
        : [...state.selectedAddonIds, addonId],
    })),

  toggleDailyAddon: (addonId) =>
    set((state) => ({
      selectedDailyAddons: state.selectedDailyAddons.some(
        (item) => item.addon_id === addonId,
      )
        ? state.selectedDailyAddons.filter((item) => item.addon_id !== addonId)
        : [
            ...state.selectedDailyAddons,
            { addon_id: addonId, estimated_days: 2, quantity: 1 },
          ],
    })),

  updateDailyAddon: (addonId, field, value) => {
    const safeValue = Math.max(
      1,
      Math.min(field === 'estimated_days' ? 365 : 10, Math.floor(value) || 1),
    )
    set((state) => ({
      selectedDailyAddons: state.selectedDailyAddons.map((item) =>
        item.addon_id === addonId ? { ...item, [field]: safeValue } : item,
      ),
    }))
  },

  calculateEstimate: async (payload) => {
    const requestId = ++activeCalcRequestId
    set({ isCalculating: true, calcError: null })

    try {
      const result = await calculateCost(payload)
      if (activeCalcRequestId !== requestId) return
      set({ calcResult: result, calcError: null, isCalculating: false })
    } catch (error) {
      if (activeCalcRequestId !== requestId) return
      set({
        calcError: formatUserFriendlyApiError(error, {
          fallbackMessage: 'Gagal menghitung estimasi biaya.',
        }),
        isCalculating: false,
      })
    }
  },
}))
