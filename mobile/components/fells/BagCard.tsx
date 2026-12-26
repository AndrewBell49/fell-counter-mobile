import SportIcon from "@/components/utils/SportIcon"
import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { IGetFellInfo } from "@/services/db/types"
import {
  openDetail,
  type DetailDestination,
} from "@/services/navigation/detailNavigation"
import { Ionicons } from "@expo/vector-icons"
import React from "react"
import { Alert, Pressable, StyleSheet, View } from "react-native"

function formatDate(dateValue: string | number): string {
  const num = Number(dateValue)
  const timestamp = !isNaN(num) ? (num < 1e11 ? num * 1000 : num) : dateValue
  const date = new Date(timestamp)

  if (isNaN(date.getTime())) return String(dateValue)

  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const year = date.getFullYear()

  return `${day}/${month}/${year}`
}

export default function BagCard({
  fellInfo,
  fellId,
  detailDepth,
  removeBag,
}: {
  fellInfo: IGetFellInfo
  fellId: number
  detailDepth: number
  removeBag: (bagId: number) => void
}) {
  const currentFell: DetailDestination = {
    pathname: "/fells/[id]",
    params: { id: fellId },
  }

  function confirmRemoveBag(bagId: number) {
    Alert.alert(
      "Remove bag",
      "Do you want to remove this bag?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            removeBag(bagId)
          },
        },
      ],
      { cancelable: true },
    )
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Bagged Dates</Text>
      {fellInfo.bags && fellInfo.bags.length > 0 ? (
        fellInfo.bags.map((bag, index) => (
          <View key={index} style={styles.bagRow}>
            <Pressable
              style={({ pressed }) => [
                styles.bagCard,
                pressed && styles.cardPressed,
                bag.excluded && { backgroundColor: COLOURS.cardSecondary },
              ]}
              onPress={() => {
                if (bag.activityId) {
                  openDetail(
                    currentFell,
                    {
                      pathname: "/activities/[id]",
                      params: { id: bag.activityId },
                    },
                    detailDepth,
                  )
                }
              }}>
              <Ionicons
                name='checkmark-circle'
                size={22}
                color={COLOURS.graph}
                style={styles.checkIcon}
              />
              <View style={styles.bagDetails}>
                <Text style={styles.listItemText}>{formatDate(bag.date)}</Text>

                {/* Activity Name with Sport Icon */}
                {bag.sport && bag.activityName && (
                  <View style={styles.activityRow}>
                    <SportIcon
                      sport={bag.sport ?? "RockClimbing"}
                      size={13}
                      color={COLOURS.textLight}
                    />
                    <Text style={styles.activityNameText} numberOfLines={1}>
                      {bag.activityName}
                    </Text>
                  </View>
                )}
              </View>
              <Ionicons
                name='chevron-forward'
                size={20}
                color={COLOURS.textLight}
              />
            </Pressable>

            {/* Remove Bag Button */}
            <Pressable
              hitSlop={6}
              style={({ pressed }) => [
                styles.removeButtonCard,
                pressed && styles.cardPressed,
                bag.excluded && { backgroundColor: COLOURS.cardSecondary },
              ]}
              onPress={() => confirmRemoveBag(bag.id)}>
              <Ionicons name='trash-outline' size={20} color='#e53935' />
            </Pressable>
          </View>
        ))
      ) : (
        <Text style={styles.emptyText}>Not bagged yet</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLOURS.text,
    marginBottom: 12,
  },
  bagRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
    marginBottom: 10,
  },
  bagCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLOURS.card,
    borderColor: COLOURS.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,

    shadowColor: COLOURS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  removeButtonCard: {
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLOURS.card,
    borderColor: COLOURS.border,
    borderWidth: 1,
    borderRadius: 12,

    shadowColor: COLOURS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.7,
  },
  checkIcon: {
    marginRight: 12,
  },
  bagDetails: {
    flex: 1,
  },
  listItemText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLOURS.text,
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  activityNameText: {
    fontSize: 14,
    color: COLOURS.textLight,
  },
  emptyText: {
    fontSize: 15,
    color: COLOURS.textLight,
    fontStyle: "italic",
  },
})
