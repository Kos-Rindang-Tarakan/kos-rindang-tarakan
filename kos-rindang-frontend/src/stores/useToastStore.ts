import { create } from 'zustand'

export type ToastVariant = 'success' | 'error' | 'info'

interface ToastState {
  message: string
  variant: ToastVariant
  isVisible: boolean
  showToast: (message: string, variant?: ToastVariant) => void
  hideToast: () => void
}

let hideTimer: ReturnType<typeof setTimeout> | null = null

export const useToastStore = create<ToastState>((set) => ({
  message: '',
  variant: 'success',
  isVisible: false,

  showToast: (message, variant = 'success') => {
    if (hideTimer) clearTimeout(hideTimer)
    set({ message, variant, isVisible: true })
    hideTimer = setTimeout(() => {
      set({ isVisible: false })
    }, 3200)
  },

  hideToast: () => {
    if (hideTimer) clearTimeout(hideTimer)
    set({ isVisible: false })
  },
}))
