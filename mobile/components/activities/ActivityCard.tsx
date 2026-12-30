import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import React from "react"
import { Pressable, StyleSheet, View } from "react-native"

interface ActivityCardProps {
  activityId: number
  activityName: string
  rank: number
  isTied?: boolean
  mainText: string
  mainSubText?: string
  mainIcon: React.ComponentProps<typeof Ionicons>["name"]
  lowerText: string
  lowerIcon: React.ComponentProps<typeof Ionicons>["name"]
}

export const ActivityCard = React.memo(
  ({
    activityId,
    activityName,
    rank,
    isTied,
    mainText,
    mainSubText,
    mainIcon,
    lowerText,
    lowerIcon,
  }: ActivityCardProps) => {
    return (
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        onPress={() =>
          router.push({
            pathname: "/activities/[id]",
            params: { id: activityId },
          })
        }>
        <View style={styles.cardContent}>
          {/* Left Column: Rank Badge & Main Information */}
          <View style={styles.leftCol}>
            <View style={styles.titleRow}>
              <View style={styles.rankBadge}>
                <Text style={styles.rankText}>
                  {isTied ? `=${rank}` : `#${rank}`}
                </Text>
              </View>

              <Text style={styles.activityName} numberOfLines={1}>
                {activityName}
              </Text>
            </View>

            <View style={styles.lowerRow}>
              <View style={styles.lowerItem}>
                <Ionicons
                  name={lowerIcon}
                  size={12}
                  color={COLOURS.textLight}
                />
                <Text style={styles.lowerText}>{lowerText}</Text>
              </View>
            </View>
          </View>

          {/* Right Column: Count Badge */}
          <View style={styles.rightCol}>
            <View style={styles.mainBadge}>
              <Ionicons name={mainIcon} size={11} color={COLOURS.pop} />
              <View style={{ flexDirection: "column" }}>
                <Text style={styles.mainBadgeText}>{mainText}</Text>
                {mainSubText && (
                  <Text style={styles.mainBadgeSubText}>{mainSubText}</Text>
                )}
              </View>
            </View>
          </View>

          <Ionicons
            name='chevron-forward'
            size={16}
            color={COLOURS.textLight}
            style={styles.chevron}
          />
        </View>
      </Pressable>
    )
  },
)

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLOURS.cardSecondary,
    borderColor: COLOURS.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 8,
    marginBottom: 8,
    shadowColor: COLOURS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.7,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  leftCol: {
    flex: 1,
    marginRight: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  rankBadge: {
    backgroundColor: COLOURS.background,
    borderColor: COLOURS.border,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  rankText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLOURS.primary,
  },
  activityName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLOURS.text,
    flex: 1,
  },
  lowerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  lowerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  lowerText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLOURS.textLight,
  },
  rightCol: {
    alignItems: "flex-end",
  },
  mainBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLOURS.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderColor: COLOURS.border,
    borderWidth: 1,
  },
  mainBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLOURS.text,
  },
  mainBadgeSubText: {
    fontSize: 9,
    fontWeight: "500",
    color: COLOURS.text,
  },
  chevron: {
    marginLeft: 6,
  },
})
