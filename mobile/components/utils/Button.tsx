import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import React from "react"
import { Pressable, StyleSheet } from "react-native"

interface ButtonProps {
  text: string
  onPress: () => void
  disabled?: boolean
}

export function Button({ text, onPress, disabled = false }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}>
      <Text style={[styles.text, disabled && styles.textDisabled]}>{text}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLOURS.graph,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  buttonDisabled: {
    backgroundColor: COLOURS.cardSecondary,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  text: {
    fontSize: 16,
    fontWeight: "700",
    color: COLOURS.card,
  },
  textDisabled: {
    color: COLOURS.textLight,
  },
})
