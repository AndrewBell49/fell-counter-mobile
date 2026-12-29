import { Alert, AlertButton } from "react-native"

export type AlertType = "info" | "success" | "warning" | "error"

export interface AlertOptions {
  title: string
  message?: string
  type?: AlertType
  buttons?: AlertButton[]
  cancelable?: boolean
}

/**
 * Base alert function.
 * Currently uses the native Alert API, but can be swapped for a custom
 * modal/toast renderer later without updating any call sites.
 */
export function showAlert({
  title,
  message,
  type = "info",
  buttons,
  cancelable = true,
}: AlertOptions) {
  // Right now `type` is ignored by the native Alert,
  // but passing it now lets a custom layout style errors/successes automatically later.
  const defaultButtons: AlertButton[] =
    buttons && buttons.length > 0 ? buttons : [{ text: "OK" }]

  Alert.alert(title, message, defaultButtons, { cancelable })
}

/** Convenience helper for error messages */
export function showError(
  message: string,
  title = "Error",
  onDismiss?: () => void,
) {
  showAlert({
    title,
    message,
    type: "error",
    buttons: [{ text: "OK", onPress: onDismiss }],
  })
}

/** Convenience helper for confirmation dialogs */
export function showConfirm({
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: {
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel?: () => void
}) {
  showAlert({
    title,
    message,
    type: destructive ? "warning" : "info",
    buttons: [
      { text: cancelText, style: "cancel", onPress: onCancel },
      {
        text: confirmText,
        style: destructive ? "destructive" : "default",
        onPress: onConfirm,
      },
    ],
  })
}
