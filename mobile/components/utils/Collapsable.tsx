import { COLOURS } from "@/constants/colours"
import { Ionicons } from "@expo/vector-icons"
import { ReactNode, useState } from "react"
import {
  LayoutAnimation,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  TextStyle,
  UIManager,
  View,
  ViewStyle,
} from "react-native"
import { Text } from "./Text"

// Enable LayoutAnimation on Android
if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}

interface CollapsableProps {
  title: string
  children: ReactNode
  defaultOpen?: boolean
  style?: StyleProp<ViewStyle>
  titleStyle?: StyleProp<TextStyle>
}

export function Collapsable({
  title,
  children,
  defaultOpen = true,
  style,
  titleStyle,
}: CollapsableProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  function handleToggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
    setIsOpen((prev) => !prev)
  }

  return (
    <View style={[styles.container, style]}>
      <Pressable
        onPress={handleToggle}
        style={({ pressed }) => [
          styles.header,
          pressed && styles.headerPressed,
        ]}
        accessibilityRole='button'
        accessibilityState={{ expanded: isOpen }}>
        <Text style={[styles.title, titleStyle]} numberOfLines={1}>
          {title}
        </Text>
        <Ionicons
          name={isOpen ? "chevron-up" : "chevron-down"}
          size={20}
          color={COLOURS.textLight}
          style={styles.chevron}
        />
      </Pressable>

      {isOpen && <View style={styles.content}>{children}</View>}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 6,
  },
  headerPressed: {
    opacity: 0.7,
  },
  title: {
    fontSize: 20,
    color: COLOURS.text,
    flex: 1,
  },
  chevron: {
    marginLeft: 8,
  },
  content: {
    overflow: "hidden",
  },
})
