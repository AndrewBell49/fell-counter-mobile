import { COLOURS } from "@/constants/colours"
import { OfflineReason, useOfflineMode } from "@/context/OfflineModeContext"
import { Ionicons } from "@expo/vector-icons"
import { Pressable, StyleSheet, Text, View } from "react-native"

const BANNER_CONFIG: Record<
  Exclude<OfflineReason, null>,
  { icon: keyof typeof Ionicons.glyphMap; text: string }
> = {
  offline: {
    icon: "cloud-offline-outline",
    text: "Offline — no internet connection",
  },
  server_down: {
    icon: "server-outline",
    text: "Server unavailable — using saved data",
  },
  rate_limited: {
    icon: "time-outline",
    text: "Rate limited — using saved data",
  },
}

export function OfflineModeIndicator() {
  const { isOffline, reason, refresh } = useOfflineMode()
  if (!isOffline) return null

  const config = BANNER_CONFIG[reason ?? "offline"]

  return (
    <View style={styles.container}>
      <View style={styles.label}>
        <Ionicons name={config.icon} size={15} color={COLOURS.text} />
        <Text style={styles.text}>{config.text}</Text>
      </View>
      <Pressable onPress={refresh} style={styles.refreshButton}>
        <Ionicons name='refresh-outline' size={15} color={COLOURS.background} />
        <Text style={styles.refreshText}>Refresh</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLOURS.cardSecondary,
  },
  label: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  text: {
    color: COLOURS.text,
    fontSize: 13,
    fontWeight: "600",
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLOURS.pop,
  },
  refreshText: {
    color: COLOURS.background,
    fontSize: 12,
    fontWeight: "700",
  },
})
