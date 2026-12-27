import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import React from "react"
import { Pressable, StyleSheet } from "react-native"

interface ButtonProps {
  text: string
  onPress: () => void
  disabled?: boolean
  colour?: string
  textColour?: string
}

export function Button({
  text,
  onPress,
  disabled = false,
  colour = COLOURS.graph,
  textColour = COLOURS.card,
}: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        !disabled && { backgroundColor: colour },
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}>
      <Text
        style={[
          styles.text,
          !disabled && { color: textColour },
          disabled && styles.textDisabled,
        ]}>
        {text}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    height: 48,
    borderRadius: 12,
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
  },
  textDisabled: {
    color: COLOURS.textLight,
  },
})
