import { useToastController } from '@tamagui/toast'
import { Alert } from 'react-native'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export type ToastOptions = {
  title?: string
  description?: string
  duration?: number
  native?: boolean // Alert.alertを使用するかどうか
}

export function useToast() {
  const toast = useToastController()

  const showToast = (
    type: ToastType,
    message: string,
    options?: ToastOptions
  ) => {
    const {
      title,
      description,
      duration = 3000,
      native = false
    } = options || {}

    // ネイティブアラートを使用する場合
    if (native) {
      Alert.alert(title || getDefaultTitle(type), message, [{ text: 'OK' }])
      return
    }

    // Tamagui Toastを使用
    toast.show(title || getDefaultTitle(type), {
      message: description || message,
      duration,
      backgroundColor: getBackgroundColor(type),
      color: getTextColor(type)
    })
  }

  const showSuccessToast = (message: string, options?: ToastOptions) => {
    showToast('success', message, options)
  }

  const showErrorToast = (message: string, options?: ToastOptions) => {
    showToast('error', message, options)
  }

  const showWarningToast = (message: string, options?: ToastOptions) => {
    showToast('warning', message, options)
  }

  const showInfoToast = (message: string, options?: ToastOptions) => {
    showToast('info', message, options)
  }

  return {
    showToast,
    showSuccessToast,
    showErrorToast,
    showWarningToast,
    showInfoToast
  }
}

function getDefaultTitle(type: ToastType): string {
  switch (type) {
    case 'success':
      return '成功'
    case 'error':
      return 'エラー'
    case 'warning':
      return '警告'
    case 'info':
      return '情報'
    default:
      return '通知'
  }
}

function getBackgroundColor(type: ToastType): string {
  switch (type) {
    case 'success':
      return '$green10'
    case 'error':
      return '$red10'
    case 'warning':
      return '$orange10'
    case 'info':
      return '$blue10'
    default:
      return '$gray10'
  }
}

function getTextColor(type: ToastType): string {
  switch (type) {
    case 'success':
      return '$green1'
    case 'error':
      return '$red1'
    case 'warning':
      return '$orange1'
    case 'info':
      return '$blue1'
    default:
      return '$gray1'
  }
}
